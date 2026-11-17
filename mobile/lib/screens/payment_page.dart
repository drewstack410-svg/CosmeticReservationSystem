import 'dart:async';
import 'dart:convert';
import 'dart:typed_data';

import 'package:flutter/material.dart';
import 'package:firebase_auth/firebase_auth.dart';
import 'package:gal/gal.dart';
import 'package:shared_preferences/shared_preferences.dart';

import '../api/payments_api.dart';
import '../api/users_api.dart';
import '../config/api_client.dart';
import '../utils/booking_consent.dart';
import '../screens/dashboard.dart';
import '../theme/app_palette.dart';

const _pendingIntentKey = 'pose:pending-appointment-payment';

class PaymentPage extends StatefulWidget {
  final String doctor;
  final String date;
  final String timeSlot;
  final String service;
  final String email;
  final String userName;
  final double totalAmount;
  /// Non-refundable fee charged on mobile booking (≤ service total).
  final double reservationFee;
  final String userUid;

  const PaymentPage({
    super.key,
    required this.doctor,
    required this.date,
    required this.timeSlot,
    required this.service,
    required this.email,
    required this.userName,
    required this.totalAmount,
    this.reservationFee = 0,
    required this.userUid,
  });

  @override
  State<PaymentPage> createState() => _PaymentPageState();
}

class _PaymentPageState extends State<PaymentPage> {
  late final TextEditingController _nameController;
  late final TextEditingController _emailController;
  late final TextEditingController _phoneController;

  static const String _paymentMethod = 'qrph';
  /// false = booking summary + terms; true = PayMongo QR checkout.
  bool _onPayOnlinePage = false;
  bool _termsAccepted = false;
  bool _needsQuestionnaire = true;
  bool _loadingProfile = true;
  final Map<String, Map<String, String>> _healthAnswers = {
    for (final question in healthQuestions)
      question.id: {'answer': '', 'details': ''},
  };
  final Map<String, TextEditingController> _detailControllers = {
    for (final question in healthQuestions) question.id: TextEditingController(),
  };
  bool _loadingIntent = false;
  bool _processingPayment = false;
  bool _finalizingPayment = false;
  bool _awaitingQrPayment = false;
  bool _holdExpired = false;
  bool _paymentDetected = false;
  bool _bookingConfirmed = false;
  String? _qrImageUrl;
  String? _errorMessage;
  AppointmentPaymentIntent? _intent;
  Timer? _qrPollTimer;
  Timer? _holdCountdownTimer;
  Duration _holdRemaining = Duration.zero;

  bool get _requiresReservationFee => widget.reservationFee > 0;
  double get _amountDueNow =>
      _requiresReservationFee ? widget.reservationFee : widget.totalAmount;

  static const int _defaultHoldSeconds = 600;

  int get _holdWindowSeconds {
    final fromIntent = _intent?.holdSeconds ?? 0;
    return fromIntent > 0 ? fromIntent : _defaultHoldSeconds;
  }

  String get _holdWindowMinutesLabel {
    final minutes = (_holdWindowSeconds / 60).ceil();
    return '$minutes';
  }

  String get _holdCountdownLabel {
    final total = _holdRemaining.inSeconds.clamp(0, _holdWindowSeconds);
    final minutes = (total ~/ 60).toString().padLeft(2, '0');
    final seconds = (total % 60).toString().padLeft(2, '0');
    return '$minutes:$seconds';
  }

  @override
  void initState() {
    super.initState();
    _nameController = TextEditingController(text: widget.userName);
    _emailController = TextEditingController(text: widget.email);
    _phoneController = TextEditingController();
    _loadHealthProfile();
  }

  Future<void> _loadHealthProfile() async {
    try {
      final user = await fetchUser(widget.userUid);
      if (!mounted) return;
      setState(() {
        _needsQuestionnaire = needsHealthQuestionnaire(user);
        _loadingProfile = false;
      });
    } catch (_) {
      if (!mounted) return;
      setState(() {
        _needsQuestionnaire = true;
        _loadingProfile = false;
      });
    }
  }

  Future<void> _openPayOnlinePage() async {
    final consentError = _consentError();
    if (consentError != null) {
      _showSnack(consentError);
      return;
    }
    setState(() {
      _onPayOnlinePage = true;
      _errorMessage = null;
      _qrImageUrl = null;
      _awaitingQrPayment = false;
    });
    await _bootstrapPayment();
    if (!mounted || _intent == null) return;
    await _handlePay();
  }

  void _backToSummary() {
    if (_finalizingPayment || _bookingConfirmed) return;
    _stopQrPolling();
    _stopHoldCountdown();
    setState(() {
      _onPayOnlinePage = false;
      _loadingIntent = false;
      _intent = null;
      _errorMessage = null;
      _awaitingQrPayment = false;
      _holdExpired = false;
      _paymentDetected = false;
      _qrImageUrl = null;
      _processingPayment = false;
      _finalizingPayment = false;
      _holdRemaining = Duration.zero;
    });
  }

  void _stopQrPolling() {
    _qrPollTimer?.cancel();
    _qrPollTimer = null;
  }

  void _stopHoldCountdown() {
    _holdCountdownTimer?.cancel();
    _holdCountdownTimer = null;
  }

  void _startHoldCountdown(AppointmentPaymentIntent intent) {
    _stopHoldCountdown();
    final holdSeconds =
        intent.holdSeconds > 0 ? intent.holdSeconds : _defaultHoldSeconds;
    // Cap to the advertised window so phone/server clock skew cannot show 11:xx
    // when the copy says 10 minutes.
    var remainingSeconds = holdSeconds;
    if (intent.holdExpiresAt != null) {
      final serverRemaining =
          intent.holdExpiresAt!.difference(DateTime.now()).inSeconds;
      remainingSeconds = serverRemaining.clamp(0, holdSeconds);
    }
    // Keep at least a few seconds so create→QR attach cannot land on an
    // immediate "window ended" flash from clock skew.
    if (remainingSeconds < 5) remainingSeconds = holdSeconds;
    final expiresAt = DateTime.now().add(Duration(seconds: remainingSeconds));

    void tick() {
      if (!mounted || _finalizingPayment || _paymentDetected || _bookingConfirmed) {
        return;
      }
      final remaining = expiresAt.difference(DateTime.now());
      if (remaining.inSeconds <= 0) {
        _stopHoldCountdown();
        unawaited(_onHoldWindowElapsed());
        return;
      }
      setState(() {
        _holdRemaining = Duration(
          seconds: remaining.inSeconds.clamp(0, holdSeconds),
        );
        _holdExpired = false;
      });
    }

    tick();
    _holdCountdownTimer = Timer.periodic(const Duration(seconds: 1), (_) => tick());
  }

  /// Hold ended — but the wallet pay may have already succeeded. Confirm first.
  Future<void> _onHoldWindowElapsed() async {
    if (!mounted || _finalizingPayment || _paymentDetected || _bookingConfirmed) {
      return;
    }

    final intentId = _intent?.paymentIntentId.trim() ?? '';
    if (intentId.isNotEmpty) {
      try {
        final status = await getAppointmentQrStatus(intentId);
        if (!mounted) return;
        if (status.paid) {
          _paymentDetected = true;
          await _handleFinalize();
          return;
        }
      } catch (_) {
        // Fall through to the expired UI; user can still tap check payment.
      }
    }

    if (!mounted || _finalizingPayment || _paymentDetected || _bookingConfirmed) {
      return;
    }

    _stopQrPolling();
    setState(() {
      _holdRemaining = Duration.zero;
      _holdExpired = true;
      _awaitingQrPayment = false;
      _errorMessage =
          'Your $_holdWindowMinutesLabel-minute booking window ended. If you already paid, tap “I already paid”. Otherwise choose another time.';
    });
  }

  @override
  void dispose() {
    _stopQrPolling();
    _stopHoldCountdown();
    _nameController.dispose();
    _emailController.dispose();
    _phoneController.dispose();
    for (final controller in _detailControllers.values) {
      controller.dispose();
    }
    super.dispose();
  }

  Future<void> _downloadQrImage() async {
    final bytes = _decodeQrImage(_qrImageUrl);
    if (bytes == null || bytes.isEmpty) {
      _showSnack('QR code is not ready yet.');
      return;
    }

    try {
      final hasAccess = await Gal.hasAccess(toAlbum: true);
      if (!hasAccess) {
        final granted = await Gal.requestAccess(toAlbum: true);
        if (!granted) {
          _showSnack('Allow photo access to save the QR code.');
          return;
        }
      }

      final name =
          'pose-qrph-${DateTime.now().millisecondsSinceEpoch}';
      await Gal.putImageBytes(bytes, name: name);
      if (!mounted) return;
      _showSnack('QR saved to your photos.');
    } on GalException catch (e) {
      if (!mounted) return;
      _showSnack(e.type.message);
    } catch (_) {
      if (!mounted) return;
      _showSnack('Could not save the QR. Please try again.');
    }
  }

  Uint8List? _decodeQrImage(String? raw) {
    if (raw == null || raw.trim().isEmpty) return null;
    final value = raw.trim();
    try {
      if (value.startsWith('data:')) {
        final comma = value.indexOf(',');
        if (comma < 0) return null;
        return base64Decode(value.substring(comma + 1));
      }
      return base64Decode(value);
    } catch (_) {
      return null;
    }
  }

  Future<void> _bootstrapPayment() async {
    setState(() {
      _loadingIntent = true;
      _errorMessage = null;
    });

    try {
      final intent = await createAppointmentPaymentIntent(
        doctor: widget.doctor,
        date: widget.date,
        timeSlot: widget.timeSlot,
        service: widget.service,
        email: _bookingEmail,
        name: _bookingName,
        totalAmount: widget.totalAmount,
        reservationFee: widget.reservationFee,
        waiverAccepted: _termsAccepted,
        policyAccepted: _termsAccepted,
        healthQuestionnaire: _needsQuestionnaire
            ? healthQuestionnairePayload(_healthAnswers)
            : null,
      );

      if (!mounted) return;

      final prefs = await SharedPreferences.getInstance();
      final pendingIntentId = prefs.getString(_pendingIntentKey);

      setState(() {
        _intent = intent;
        _loadingIntent = false;
        _holdExpired = false;
      });
      _startHoldCountdown(intent);

      // Resume an in-progress QR checkout if this intent was already started.
      if (pendingIntentId == intent.paymentIntentId) {
        _startQrPolling(intent.paymentIntentId);
      }
    } on ApiException catch (e) {
      if (!mounted) return;
      setState(() {
        _loadingIntent = false;
        _errorMessage = e.message;
      });
    } catch (e) {
      if (!mounted) return;
      setState(() {
        _loadingIntent = false;
        _errorMessage = 'Failed to start payment. Please try again.';
      });
    }
  }

  Future<void> _savePendingIntent(String paymentIntentId) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString(_pendingIntentKey, paymentIntentId);
  }

  Future<void> _clearPendingIntent() async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.remove(_pendingIntentKey);
  }

  void _showSnack(String message) {
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(content: Text(message)),
    );
  }

  Future<void> _showBookingSuccessDialog() async {
    await showDialog<void>(
      context: context,
      barrierDismissible: false,
      builder: (context) => AlertDialog(
        title: const Text('Booking submitted'),
        content: Text(
          _requiresReservationFee
              ? 'Your non-refundable reservation fee of ₱${widget.reservationFee.toStringAsFixed(2)} was received.\nRemaining service balance: ₱${(widget.totalAmount - widget.reservationFee).clamp(0, widget.totalAmount).toStringAsFixed(2)}.\nYou will be notified at ${_emailController.text.trim()} once your appointment is confirmed.'
              : 'Your payment was received.\nYou will be notified at ${_emailController.text.trim()} once your appointment is confirmed.',
        ),
        actions: [
          FilledButton(
            onPressed: () {
              Navigator.of(context).pop();
              Navigator.of(context).pushAndRemoveUntil(
                MaterialPageRoute(
                  builder: (_) => DashboardPage(
                    userUid: widget.userUid,
                    initialIndex: 1,
                  ),
                ),
                (route) => false,
              );
            },
            child: const Text('Done'),
          ),
        ],
      ),
    );
  }

  Future<void> _handlePay() async {
    if (_intent == null) return;

    final consentError = _consentError();
    if (consentError != null) {
      _showSnack(consentError);
      return;
    }

    final name = _nameController.text.trim().isNotEmpty
        ? _nameController.text.trim()
        : _bookingName;
    final email = _emailController.text.trim().isNotEmpty
        ? _emailController.text.trim()
        : _bookingEmail;
    if (name.isEmpty || email.isEmpty) {
      setState(() {
        _errorMessage = 'Your profile is missing name or email.';
      });
      return;
    }

    setState(() {
      _processingPayment = true;
      _errorMessage = null;
    });

    try {
      final result = await payAppointment(
        paymentIntentId: _intent!.paymentIntentId,
        paymentMethodType: _paymentMethod,
        name: name,
        email: email,
        phone: _phoneController.text.trim(),
        doctor: widget.doctor,
        date: widget.date,
        timeSlot: widget.timeSlot,
        service: widget.service,
      );

      if (!mounted) return;

      await _savePendingIntent(result.paymentIntentId);

      final qrUrl = result.qrImageUrl?.trim() ?? '';
      if (qrUrl.isEmpty) {
        setState(() {
          _processingPayment = false;
          _errorMessage = 'PayMongo did not return a QR code. Try again.';
        });
        return;
      }
      setState(() {
        _processingPayment = false;
        _awaitingQrPayment = true;
        _qrImageUrl = qrUrl;
      });
      _startQrPolling(result.paymentIntentId);
      if (result.status == 'succeeded') {
        await _handleFinalize();
      }
    } on ApiException catch (e) {
      if (!mounted) return;
      setState(() {
        _processingPayment = false;
        _errorMessage = e.message;
      });
    } catch (_) {
      if (!mounted) return;
      setState(() {
        _processingPayment = false;
        _errorMessage = 'Payment could not be started. Please try again.';
      });
    }
  }

  void _startQrPolling(String paymentIntentId) {
    _stopQrPolling();
    _qrPollTimer = Timer.periodic(const Duration(seconds: 3), (_) async {
      if (!mounted || _finalizingPayment || _paymentDetected || _bookingConfirmed) {
        return;
      }
      try {
        final status = await getAppointmentQrStatus(paymentIntentId);
        if (!mounted || _paymentDetected || _bookingConfirmed) return;
        if (status.qrImageUrl != null && status.qrImageUrl!.isNotEmpty) {
          setState(() => _qrImageUrl = status.qrImageUrl);
        }
        if (status.paid) {
          _paymentDetected = true;
          _stopQrPolling();
          _stopHoldCountdown();
          await _handleFinalize();
        }
      } catch (_) {
        // Keep polling through transient errors.
      }
    });
  }

  Future<void> _checkQrPaymentNow() async {
    if (_intent == null || _finalizingPayment || _bookingConfirmed) return;
    setState(() => _errorMessage = null);
    try {
      final status = await getAppointmentQrStatus(_intent!.paymentIntentId);
      if (!mounted) return;
      if (status.qrImageUrl != null && status.qrImageUrl!.isNotEmpty) {
        setState(() {
          _qrImageUrl = status.qrImageUrl;
          if (_holdExpired) _awaitingQrPayment = true;
        });
      }
      if (status.paid) {
        _paymentDetected = true;
        _stopQrPolling();
        _stopHoldCountdown();
        await _handleFinalize();
      } else {
        _showSnack(
          _holdExpired
              ? 'No payment found yet. If you just paid, wait a few seconds and try again.'
              : 'Payment not received yet. Scan the QR, then check again.',
        );
      }
    } on ApiException catch (e) {
      if (!mounted) return;
      setState(() => _errorMessage = e.message);
    } catch (_) {
      if (!mounted) return;
      setState(() => _errorMessage = 'Could not check QR payment status.');
    }
  }

  Future<void> _handleFinalize() async {
    if (_intent == null || _bookingConfirmed) return;
    if (_finalizingPayment) return;

    _paymentDetected = true;
    _stopQrPolling();
    _stopHoldCountdown();
    setState(() {
      _finalizingPayment = true;
      _holdExpired = false;
      _errorMessage = null;
      _awaitingQrPayment = false;
      _qrImageUrl = null;
    });

    try {
      AppointmentFinalizeResult? result;
      ApiException? lastError;

      // PayMongo can briefly report paid on QR poll before intent is
      // fully `succeeded` for finalize — retry instead of bouncing to QR.
      for (var attempt = 0; attempt < 6; attempt++) {
        try {
          result = await finalizeAppointmentPayment(
            paymentIntentId: _intent!.paymentIntentId,
            paymentMethodType: _paymentMethod,
          );
          lastError = null;
          break;
        } on ApiException catch (e) {
          lastError = e;
          final waiting = e.statusCode == 409
              || e.message.toLowerCase().contains('not completed');
          if (!waiting || attempt == 5) rethrow;
          await Future<void>.delayed(Duration(seconds: 1 + attempt));
          if (!mounted || _bookingConfirmed) return;
        }
      }

      if (result == null) {
        throw lastError ?? ApiException('Could not confirm payment yet.');
      }

      if (!mounted) return;

      await _clearPendingIntent();

      if (!mounted) return;

      if (!result.fulfilled && !result.alreadyFulfilled) {
        setState(() {
          _finalizingPayment = false;
          _errorMessage =
              'Payment was received, but the booking was not created yet. Tap Confirm booking to try again.';
        });
        return;
      }

      setState(() {
        _finalizingPayment = false;
        _bookingConfirmed = true;
        _holdExpired = false;
        _errorMessage = null;
      });

      await _showBookingSuccessDialog();
    } on ApiException catch (e) {
      if (!mounted) return;
      setState(() {
        _finalizingPayment = false;
        _errorMessage = e.message;
      });
    } catch (_) {
      if (!mounted) return;
      setState(() {
        _finalizingPayment = false;
        _errorMessage =
            'Payment was received, but confirmation timed out. Tap Confirm booking to try again.';
      });
    }
  }

  String get _bookingEmail {
    final email = widget.email.trim();
    if (email.isNotEmpty) return email;
    return FirebaseAuth.instance.currentUser?.email?.trim() ?? '';
  }

  String get _bookingName {
    final name = widget.userName.trim();
    if (name.isNotEmpty && name != '—') return name;
    final displayName = FirebaseAuth.instance.currentUser?.displayName?.trim();
    if (displayName != null && displayName.isNotEmpty) return displayName;
    return _bookingEmail;
  }

  @override
  Widget build(BuildContext context) {
    final isBusy = _processingPayment || _finalizingPayment;

    return Scaffold(
      backgroundColor: livePalette.background,
      appBar: AppBar(
        leading: _onPayOnlinePage
            ? IconButton(
                icon: const Icon(Icons.arrow_back),
                onPressed: (_finalizingPayment || _paymentDetected || _bookingConfirmed)
                    ? null
                    : _backToSummary,
              )
            : null,
        title: Text(_onPayOnlinePage ? 'Pay online' : 'Payment'),
        bottom: PreferredSize(
          preferredSize: const Size.fromHeight(1),
          child: Divider(height: 1, color: livePalette.navbarBorder),
        ),
      ),
      body: SafeArea(
        top: false,
        bottom: false,
        child: _onPayOnlinePage
            ? _buildOnlineFlow(isBusy)
            : _buildPaymentSummary(isBusy),
      ),
      bottomNavigationBar: SafeArea(
        top: false,
        child: _AmountDueBar(
          totalAmount: _amountDueNow,
          label: _requiresReservationFee ? 'Reservation fee due' : 'Amount due',
          actionLabel: _footerActionLabel,
          onAction: _footerOnAction,
          isBusy: _footerIsBusy,
        ),
      ),
    );
  }

  String? get _footerActionLabel {
    if (!_onPayOnlinePage) return 'Pay Now';
    if (_bookingConfirmed || _finalizingPayment) return null;
    if (_paymentDetected && _intent != null) return 'Confirm booking';
    if (_loadingIntent || _processingPayment) return null;
    if (_holdExpired && _intent != null) return 'I already paid';
    if (_errorMessage != null && _qrImageUrl == null && !_holdExpired) return null;
    if (_awaitingQrPayment && _qrImageUrl != null) return 'Check payment';
    return null;
  }

  VoidCallback? get _footerOnAction {
    if (!_onPayOnlinePage) {
      return (_processingPayment || _finalizingPayment) ? null : _openPayOnlinePage;
    }
    if (_bookingConfirmed || _finalizingPayment || _intent == null) return null;
    if (_paymentDetected) return _handleFinalize;
    if (_holdExpired) return _checkQrPaymentNow;
    if (!_awaitingQrPayment || _qrImageUrl == null) return null;
    return _checkQrPaymentNow;
  }

  bool get _footerIsBusy {
    if (!_onPayOnlinePage) return false;
    return _finalizingPayment;
  }

  Widget _buildPaymentSummary(bool isBusy) {
    return ListView(
      padding: const EdgeInsets.fromLTRB(16, 16, 16, 12),
      children: [
        _BookingSummaryCard(
          doctor: widget.doctor,
          date: widget.date,
          timeSlot: widget.timeSlot,
          service: widget.service,
          totalAmount: widget.totalAmount,
          reservationFee: widget.reservationFee,
        ),
        const SizedBox(height: 16),
        const _BookingRaceNotice(),
        if (_requiresReservationFee) ...[
          const SizedBox(height: 16),
          const _SectionLabel(title: 'Reservation fee'),
          const SizedBox(height: 8),
          Text(
            'A non-refundable reservation fee of ₱${widget.reservationFee.toStringAsFixed(2)} '
            'is required to hold this booking. Pay with PayMongo QR Ph.',
            style: TextStyle(
              fontSize: 13,
              color: livePalette.textMuted,
              height: 1.4,
            ),
          ),
        ] else ...[
          const SizedBox(height: 16),
          Text(
            'Pay securely with PayMongo QR Ph. Scan the code with your bank or e-wallet app.',
            style: TextStyle(
              fontSize: 13,
              color: livePalette.textMuted,
              height: 1.4,
            ),
          ),
        ],
        const SizedBox(height: 20),
        _buildConsent(isBusy: isBusy),
      ],
    );
  }

  String? _consentError() {
    if (!_termsAccepted) {
      return 'Accept the waiver and clinic policy before paying.';
    }
    if (_needsQuestionnaire) {
      return healthQuestionnaireError(_healthAnswers);
    }
    return null;
  }

  Widget _buildConsent({required bool isBusy}) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        const _SectionLabel(title: 'Waiver and clinic policy'),
        const SizedBox(height: 8),
        Text(
          '$waiverText $policyText',
          style: TextStyle(fontSize: 12, height: 1.4, color: livePalette.textMuted),
        ),
        CheckboxListTile(
          contentPadding: EdgeInsets.zero,
          value: _termsAccepted,
          onChanged: isBusy ? null : (value) => setState(() => _termsAccepted = value ?? false),
          activeColor: livePalette.primary,
          controlAffinity: ListTileControlAffinity.leading,
          title: const Text(
            'I have read and accept the waiver and clinic policy',
            style: TextStyle(fontSize: 13),
          ),
        ),
        if (_loadingProfile)
          const Padding(
            padding: EdgeInsets.only(top: 12),
            child: LinearProgressIndicator(),
          )
        else if (_needsQuestionnaire) ...[
          const SizedBox(height: 8),
          const _SectionLabel(title: 'Health questionnaire'),
          const SizedBox(height: 8),
          Text(
            'New clients answer every item before booking. Add details when the answer is yes.',
            style: TextStyle(fontSize: 12, height: 1.4, color: livePalette.textMuted),
          ),
          const SizedBox(height: 8),
          ...healthQuestions.map((question) {
            final current = _healthAnswers[question.id] ?? {'answer': '', 'details': ''};
            return Padding(
              padding: const EdgeInsets.only(bottom: 10),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(question.label, style: const TextStyle(fontWeight: FontWeight.w600)),
                  Row(
                    children: [
                      Expanded(
                        child: RadioListTile<String>(
                          contentPadding: EdgeInsets.zero,
                          dense: true,
                          value: 'no',
                          groupValue: current['answer'],
                          onChanged: isBusy
                              ? null
                              : (value) => setState(() {
                                    _detailControllers[question.id]?.clear();
                                    _healthAnswers[question.id] = {'answer': value ?? 'no', 'details': ''};
                                  }),
                          title: const Text('No'),
                        ),
                      ),
                      Expanded(
                        child: RadioListTile<String>(
                          contentPadding: EdgeInsets.zero,
                          dense: true,
                          value: 'yes',
                          groupValue: current['answer'],
                          onChanged: isBusy
                              ? null
                              : (value) => setState(() {
                                    _healthAnswers[question.id] = {
                                      'answer': value ?? 'yes',
                                      'details': current['details'] ?? '',
                                    };
                                  }),
                          title: const Text('Yes'),
                        ),
                      ),
                    ],
                  ),
                  if (current['answer'] == 'yes')
                    TextField(
                      controller: _detailControllers[question.id],
                      decoration: InputDecoration(
                        labelText: '${question.label} details',
                        border: const OutlineInputBorder(),
                      ),
                      onChanged: (value) {
                        _healthAnswers[question.id] = {'answer': 'yes', 'details': value};
                      },
                    ),
                ],
              ),
            );
          }),
        ],
      ],
    );
  }

  Widget _buildOnlineFlow(bool isBusy) {
    // Once PayMongo reports paid, never return to the QR screen.
    if (_paymentDetected && !_bookingConfirmed) {
      if (_finalizingPayment || _errorMessage == null) {
        return Center(
          child: Padding(
            padding: const EdgeInsets.all(24),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                CircularProgressIndicator(color: livePalette.primary),
                const SizedBox(height: 16),
                Text(
                  'Payment received. Confirming your booking…',
                  textAlign: TextAlign.center,
                  style: TextStyle(fontSize: 14, color: livePalette.text),
                ),
                const SizedBox(height: 8),
                Text(
                  'Please keep this screen open.',
                  textAlign: TextAlign.center,
                  style: TextStyle(fontSize: 13, color: livePalette.textMuted),
                ),
              ],
            ),
          ),
        );
      }

      return _PaymentErrorState(
        message: _errorMessage!,
        onRetry: _handleFinalize,
        retryLabel: 'Confirm booking',
      );
    }

    if (_loadingIntent || (_processingPayment && _qrImageUrl == null)) {
      return Center(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            CircularProgressIndicator(color: livePalette.primary),
            const SizedBox(height: 16),
            Text(
              'Preparing PayMongo QR…',
              style: TextStyle(fontSize: 13, color: livePalette.textMuted),
            ),
          ],
        ),
      );
    }

    if (_holdExpired || (_errorMessage != null && _qrImageUrl == null)) {
      return _PaymentErrorState(
        message: _errorMessage ??
            'Your $_holdWindowMinutesLabel-minute booking window ended. Choose a time again — slots are first-come, first-served.',
        onRetry: _holdExpired
            ? () {
                if (Navigator.of(context).canPop()) {
                  Navigator.of(context).pop();
                }
              }
            : _openPayOnlinePage,
        retryLabel: _holdExpired ? 'Choose another time' : 'Try again',
        secondaryLabel: _holdExpired && _intent != null ? 'I already paid' : null,
        onSecondary: _holdExpired && _intent != null ? _checkQrPaymentNow : null,
      );
    }

    final qrBytes = _decodeQrImage(_qrImageUrl);

    return Center(
      child: SingleChildScrollView(
        padding: const EdgeInsets.fromLTRB(24, 24, 24, 16),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            _HoldCountdownBanner(
              remainingLabel: _holdCountdownLabel,
              expired: _holdExpired,
              windowMinutesLabel: _holdWindowMinutesLabel,
            ),
            const SizedBox(height: 20),
            Text(
              '₱${_amountDueNow.toStringAsFixed(2)}',
              style: TextStyle(
                fontSize: 22,
                fontWeight: FontWeight.w800,
                color: livePalette.primary,
              ),
            ),
            const SizedBox(height: 6),
            Text(
              'Scan with your bank or e-wallet app',
              textAlign: TextAlign.center,
              style: TextStyle(fontSize: 13, color: livePalette.textMuted),
            ),
            const SizedBox(height: 20),
            if (_holdExpired)
              Icon(Icons.timer_off_outlined, size: 72, color: livePalette.error)
            else if (qrBytes != null)
              ClipRRect(
                borderRadius: BorderRadius.circular(12),
                child: Image.memory(
                  qrBytes,
                  width: 260,
                  height: 260,
                  fit: BoxFit.contain,
                ),
              )
            else
              SizedBox(
                width: 260,
                height: 260,
                child: Center(
                  child: CircularProgressIndicator(color: livePalette.primary),
                ),
              ),
            if (_finalizingPayment) ...[
              const SizedBox(height: 16),
              Text(
                'Confirming payment…',
                style: TextStyle(fontSize: 13, color: livePalette.textMuted),
              ),
            ],
            const SizedBox(height: 16),
            OutlinedButton.icon(
              onPressed: isBusy || _holdExpired || qrBytes == null
                  ? null
                  : _downloadQrImage,
              icon: const Icon(Icons.download_outlined, size: 18),
              label: const Text('Download QR'),
            ),
          ],
        ),
      ),
    );
  }
}

class _AmountDueBar extends StatelessWidget {
  const _AmountDueBar({
    required this.totalAmount,
    this.label = 'Amount due',
    required this.actionLabel,
    required this.onAction,
    required this.isBusy,
  });

  final double totalAmount;
  final String label;
  final String? actionLabel;
  final VoidCallback? onAction;
  final bool isBusy;

  @override
  Widget build(BuildContext context) {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.fromLTRB(16, 12, 16, 12),
      decoration: BoxDecoration(
        color: livePalette.footerBackground,
        border: Border(top: BorderSide(color: livePalette.footerBorder)),
      ),
                        child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        mainAxisSize: MainAxisSize.min,
                          children: [
          if (actionLabel != null) ...[
            FilledButton(
              onPressed: onAction,
              style: FilledButton.styleFrom(
                backgroundColor: livePalette.primary,
                foregroundColor: livePalette.primaryContrast,
                minimumSize: const Size.fromHeight(48),
                side: BorderSide(color: livePalette.footerText, width: 1.5),
                shape: RoundedRectangleBorder(
                  borderRadius: BorderRadius.circular(10),
                ),
              ),
              child: isBusy
                  ? SizedBox(
                      width: 22,
                      height: 22,
                      child: CircularProgressIndicator(
                        strokeWidth: 2,
                        color: livePalette.primaryContrast,
                      ),
                    )
                  : Text(
                      actionLabel!,
                      style: const TextStyle(
                        fontWeight: FontWeight.w600,
                      ),
                    ),
                            ),
                            const SizedBox(height: 12),
          ],
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text(
                label,
                style: TextStyle(
                  fontSize: 13,
                  color: livePalette.footerTextMuted,
                ),
              ),
              Text(
                '₱${totalAmount.toStringAsFixed(2)}',
                style: TextStyle(
                  fontSize: 18,
                  fontWeight: FontWeight.w700,
                  color: livePalette.footerText,
                ),
              ),
            ],
          ),
        ],
      ),
    );
  }
}

class _PaymentErrorState extends StatelessWidget {
  const _PaymentErrorState({
    required this.message,
    required this.onRetry,
    this.retryLabel = 'Try again',
    this.secondaryLabel,
    this.onSecondary,
  });

  final String message;
  final VoidCallback onRetry;
  final String retryLabel;
  final String? secondaryLabel;
  final VoidCallback? onSecondary;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.all(24),
      child: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          Icon(
            retryLabel == 'Choose another time'
                ? Icons.timer_off_outlined
                : Icons.error_outline,
            color: livePalette.error,
            size: 40,
          ),
          const SizedBox(height: 12),
          Text(
            message,
            textAlign: TextAlign.center,
            style: TextStyle(color: livePalette.text, fontSize: 14),
          ),
          const SizedBox(height: 16),
          if (onSecondary != null && secondaryLabel != null) ...[
            FilledButton(
              onPressed: onSecondary,
              child: Text(secondaryLabel!),
            ),
            const SizedBox(height: 10),
          ],
          OutlinedButton(onPressed: onRetry, child: Text(retryLabel)),
        ],
      ),
    );
  }
}

class _SectionLabel extends StatelessWidget {
  const _SectionLabel({required this.title});

  final String title;

  @override
  Widget build(BuildContext context) {
    return Text(
      title,
      style: TextStyle(
        fontSize: 13,
        fontWeight: FontWeight.w600,
        color: livePalette.text,
      ),
    );
  }
}

class _BookingSummaryCard extends StatelessWidget {
  const _BookingSummaryCard({
    required this.doctor,
    required this.date,
    required this.timeSlot,
    required this.service,
    required this.totalAmount,
    this.reservationFee = 0,
  });

  final String doctor;
  final String date;
  final String timeSlot;
  final String service;
  final double totalAmount;
  final double reservationFee;

  @override
  Widget build(BuildContext context) {
    final hasFee = reservationFee > 0;
    final remaining = (totalAmount - reservationFee).clamp(0, totalAmount);
    return DecoratedBox(
      decoration: BoxDecoration(
        color: livePalette.paper,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: livePalette.border),
      ),
      child: Padding(
        padding: const EdgeInsets.all(14),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              'Booking summary',
              style: TextStyle(
                fontSize: 13,
                fontWeight: FontWeight.w600,
                color: livePalette.text,
              ),
            ),
            const SizedBox(height: 12),
            _SummaryRow(icon: Icons.medical_services_outlined, label: service),
            const SizedBox(height: 8),
            _SummaryRow(
              icon: Icons.person_outline,
              label: doctor.trim().isEmpty ? 'Specialist: to be assigned' : doctor,
            ),
            const SizedBox(height: 8),
            _SummaryRow(
              icon: Icons.calendar_today_outlined,
              label: '$date · $timeSlot',
            ),
            const SizedBox(height: 12),
            Divider(height: 1, color: livePalette.border),
            const SizedBox(height: 12),
            Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Text(
                  'Service total',
                  style: TextStyle(fontSize: 13, color: livePalette.textMuted),
                ),
                Text(
                  '₱${totalAmount.toStringAsFixed(2)}',
                  style: TextStyle(
                    fontSize: 16,
                    fontWeight: FontWeight.w700,
                    color: livePalette.primary,
                  ),
                ),
              ],
            ),
            if (hasFee) ...[
              const SizedBox(height: 8),
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Text(
                    'Reservation fee (due now)',
                    style: TextStyle(fontSize: 12, color: livePalette.textMuted),
                  ),
                  Text(
                    '₱${reservationFee.toStringAsFixed(2)}',
                    style: TextStyle(
                      fontSize: 14,
                      fontWeight: FontWeight.w700,
                      color: livePalette.text,
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 4),
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  Text(
                    'Remaining at clinic',
                    style: TextStyle(fontSize: 12, color: livePalette.textMuted),
                  ),
                  Text(
                    '₱${remaining.toStringAsFixed(2)}',
                    style: TextStyle(fontSize: 12, color: livePalette.textMuted),
                  ),
                ],
              ),
              const SizedBox(height: 8),
              Text(
                'Reservation fee is non-refundable.',
                style: TextStyle(
                  fontSize: 11,
                  fontWeight: FontWeight.w600,
                  color: livePalette.error,
                ),
              ),
            ],
          ],
        ),
      ),
    );
  }
}

class _SummaryRow extends StatelessWidget {
  const _SummaryRow({
    required this.icon,
    required this.label,
  });

  final IconData icon;
  final String label;

  @override
  Widget build(BuildContext context) {
    return Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Icon(icon, size: 16, color: livePalette.textMuted),
        const SizedBox(width: 8),
        Expanded(
          child: Text(
            label,
            style: TextStyle(fontSize: 13, color: livePalette.text),
          ),
        ),
      ],
    );
  }
}

class _BookingRaceNotice extends StatelessWidget {
  const _BookingRaceNotice();

  @override
  Widget build(BuildContext context) {
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.all(12),
      decoration: BoxDecoration(
        color: livePalette.primary.withValues(alpha: 0.08),
        borderRadius: BorderRadius.circular(10),
        border: Border.all(color: livePalette.primary.withValues(alpha: 0.25)),
      ),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Icon(Icons.timer_outlined, size: 20, color: livePalette.primary),
          const SizedBox(width: 10),
          Expanded(
            child: Text(
              'First come, first served. You have 10 minutes to finish payment and lock this slot. If time runs out, another client can book it.',
              style: TextStyle(
                fontSize: 12.5,
                height: 1.4,
                color: livePalette.text,
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _HoldCountdownBanner extends StatelessWidget {
  const _HoldCountdownBanner({
    required this.remainingLabel,
    required this.expired,
    this.windowMinutesLabel = '10',
  });

  final String remainingLabel;
  final bool expired;
  final String windowMinutesLabel;

  @override
  Widget build(BuildContext context) {
    final accent = expired ? livePalette.error : livePalette.primary;
    return Container(
      width: double.infinity,
      padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 12),
      decoration: BoxDecoration(
        color: accent.withValues(alpha: 0.1),
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: accent.withValues(alpha: 0.35)),
      ),
      child: Column(
        children: [
          Text(
            expired ? 'Booking window ended' : 'Time left to pay',
            style: TextStyle(
              fontSize: 12,
              fontWeight: FontWeight.w600,
              color: accent,
            ),
          ),
          const SizedBox(height: 4),
          Text(
            remainingLabel,
            style: TextStyle(
              fontSize: 28,
              fontWeight: FontWeight.w800,
              letterSpacing: 1.2,
              color: accent,
            ),
          ),
          const SizedBox(height: 4),
          Text(
            expired
                ? 'Go back and pick a time again. Slots are first-come, first-served.'
                : 'Finish within $windowMinutesLabel minutes so no one else takes this slot.',
            textAlign: TextAlign.center,
            style: TextStyle(
              fontSize: 12,
              height: 1.35,
              color: livePalette.textMuted,
            ),
          ),
        ],
      ),
    );
  }
}

