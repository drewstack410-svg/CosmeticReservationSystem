import 'dart:async';
import 'dart:convert';
import 'dart:typed_data';

import 'package:firebase_auth/firebase_auth.dart';
import 'package:flutter/material.dart';
import 'package:gal/gal.dart';

import '../api/payments_api.dart';
import '../api/users_api.dart';
import '../config/api_client.dart';
import '../theme/app_palette.dart';
import '../utils/vip_discount.dart';

class VipPaymentPage extends StatefulWidget {
  const VipPaymentPage({
    super.key,
    required this.userUid,
    required this.vipFee,
  });

  final String userUid;
  final double vipFee;

  @override
  State<VipPaymentPage> createState() => _VipPaymentPageState();
}

class _VipPaymentPageState extends State<VipPaymentPage> {
  static const String _paymentMethod = 'qrph';

  bool _loadingIntent = true;
  bool _processingPayment = false;
  bool _finalizingPayment = false;
  bool _awaitingQrPayment = false;
  String? _qrImageUrl;
  String? _errorMessage;
  AppointmentPaymentIntent? _intent;
  Timer? _qrPollTimer;
  String _name = '';
  String _email = '';

  String get _feeLabel {
    final amount = widget.vipFee;
    return '₱${amount.toStringAsFixed(amount.truncateToDouble() == amount ? 0 : 2)}';
  }

  @override
  void initState() {
    super.initState();
    _bootstrap();
  }

  @override
  void dispose() {
    _qrPollTimer?.cancel();
    super.dispose();
  }

  Future<void> _bootstrap() async {
    await _loadProfile();
    await _createIntentAndPay();
  }

  Future<void> _loadProfile() async {
    try {
      final user = await fetchUser(widget.userUid);
      final auth = FirebaseAuth.instance.currentUser;
      _name = (user?['displayName'] ?? user?['name'] ?? auth?.displayName ?? '')
          .toString()
          .trim();
      _email = (user?['email'] ?? auth?.email ?? '').toString().trim();
    } catch (_) {
      final auth = FirebaseAuth.instance.currentUser;
      _name = auth?.displayName?.trim() ?? '';
      _email = auth?.email?.trim() ?? '';
    }
  }

  Future<void> _createIntentAndPay() async {
    setState(() {
      _loadingIntent = true;
      _processingPayment = true;
      _errorMessage = null;
      _qrImageUrl = null;
      _awaitingQrPayment = false;
    });

    try {
      final intent = await createVipMembershipIntent(
        name: _name,
        email: _email,
      );
      if (!mounted) return;
      setState(() {
        _intent = intent;
        _loadingIntent = false;
      });

      final result = await payAppointment(
        paymentIntentId: intent.paymentIntentId,
        paymentMethodType: _paymentMethod,
        name: _name.isNotEmpty ? _name : 'VIP member',
        email: _email.isNotEmpty ? _email : 'member@pose.clinic',
        phone: '',
        doctor: '',
        date: '',
        timeSlot: '',
        service: 'VIP membership',
      );

      if (!mounted) return;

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
        _loadingIntent = false;
        _processingPayment = false;
        _errorMessage = e.message;
      });
    } catch (_) {
      if (!mounted) return;
      setState(() {
        _loadingIntent = false;
        _processingPayment = false;
        _errorMessage = 'Could not start VIP payment. Please try again.';
      });
    }
  }

  void _startQrPolling(String paymentIntentId) {
    _qrPollTimer?.cancel();
    _qrPollTimer = Timer.periodic(const Duration(seconds: 3), (_) async {
      if (!mounted || _finalizingPayment) return;
      try {
        final status = await getAppointmentQrStatus(paymentIntentId);
        if (!mounted) return;
        if (status.qrImageUrl != null && status.qrImageUrl!.isNotEmpty) {
          setState(() => _qrImageUrl = status.qrImageUrl);
        }
        if (status.paid) {
          _qrPollTimer?.cancel();
          await _handleFinalize();
        }
      } catch (_) {}
    });
  }

  Future<void> _checkQrPaymentNow() async {
    if (_intent == null || _finalizingPayment) return;
    setState(() => _errorMessage = null);
    try {
      final status = await getAppointmentQrStatus(_intent!.paymentIntentId);
      if (!mounted) return;
      if (status.qrImageUrl != null && status.qrImageUrl!.isNotEmpty) {
        setState(() => _qrImageUrl = status.qrImageUrl);
      }
      if (status.paid) {
        _qrPollTimer?.cancel();
        await _handleFinalize();
      } else {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            content: Text('Payment not received yet. Scan the QR, then check again.'),
          ),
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
    if (_intent == null) return;
    _qrPollTimer?.cancel();
    setState(() {
      _finalizingPayment = true;
      _errorMessage = null;
      _awaitingQrPayment = false;
    });

    try {
      final result = await finalizeVipMembershipPayment(
        paymentIntentId: _intent!.paymentIntentId,
      );
      if (!mounted) return;
      setState(() => _finalizingPayment = false);

      if (!result.fulfilled && !result.alreadyVip && !result.isVip) {
        setState(() {
          _errorMessage =
              'Payment verified but VIP was not activated. Contact the clinic.';
        });
        return;
      }

      await showDialog<void>(
        context: context,
        barrierDismissible: false,
        builder: (context) => AlertDialog(
          title: const Text('Welcome to VIP'),
          content: Text(
            'Your VIP membership is active. Enjoy ₱${vipDiscountAmount.toStringAsFixed(0)} off your bookings.',
          ),
          actions: [
            FilledButton(
              onPressed: () {
                Navigator.of(context).pop();
                Navigator.of(context).pop(true);
              },
              child: const Text('Done'),
            ),
          ],
        ),
      );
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
        _errorMessage = 'Could not confirm payment yet. Try again in a moment.';
      });
    }
  }

  Uint8List? _decodeQrImage(String? url) {
    final value = url?.trim() ?? '';
    if (!value.startsWith('data:')) return null;
    final comma = value.indexOf(',');
    if (comma < 0) return null;
    try {
      return base64Decode(value.substring(comma + 1));
    } catch (_) {
      return null;
    }
  }

  Future<void> _saveQr() async {
    final bytes = _decodeQrImage(_qrImageUrl);
    if (bytes == null) return;
    try {
      await Gal.putImageBytes(bytes, name: 'pose-vip-qr');
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('QR saved to gallery')),
      );
    } catch (_) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Could not save QR image')),
      );
    }
  }

  @override
  Widget build(BuildContext context) {
    final isBusy = _processingPayment || _finalizingPayment;
    final qrBytes = _decodeQrImage(_qrImageUrl);

    return Scaffold(
      backgroundColor: livePalette.background,
      appBar: AppBar(
        title: const Text('Pay online'),
        bottom: PreferredSize(
          preferredSize: const Size.fromHeight(1),
          child: Divider(height: 1, color: livePalette.navbarBorder),
        ),
      ),
      body: SafeArea(
        child: _loadingIntent || (_processingPayment && _qrImageUrl == null)
            ? Center(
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
              )
            : (_errorMessage != null && _qrImageUrl == null)
                ? Center(
                    child: Padding(
                      padding: const EdgeInsets.all(24),
                      child: Column(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Text(
                            _errorMessage!,
                            textAlign: TextAlign.center,
                            style: TextStyle(color: livePalette.error),
                          ),
                          const SizedBox(height: 16),
                          FilledButton(
                            onPressed: isBusy ? null : _createIntentAndPay,
                            child: const Text('Try again'),
                          ),
                        ],
                      ),
                    ),
                  )
                : Center(
                    child: SingleChildScrollView(
                      padding: const EdgeInsets.fromLTRB(24, 24, 24, 16),
                      child: Column(
                        mainAxisSize: MainAxisSize.min,
                        children: [
                          Text(
                            'VIP membership',
                            style: TextStyle(
                              fontSize: 18,
                              fontWeight: FontWeight.w700,
                              color: livePalette.text,
                            ),
                          ),
                          const SizedBox(height: 6),
                          Text(
                            'Scan this QR with your bank or e-wallet app to pay $_feeLabel.',
                            textAlign: TextAlign.center,
                            style: TextStyle(
                              fontSize: 13,
                              height: 1.4,
                              color: livePalette.textMuted,
                            ),
                          ),
                          const SizedBox(height: 20),
                          if (_qrImageUrl != null)
                            ClipRRect(
                              borderRadius: BorderRadius.circular(12),
                              child: qrBytes != null
                                  ? Image.memory(
                                      qrBytes,
                                      width: 260,
                                      height: 260,
                                      fit: BoxFit.contain,
                                    )
                                  : Image.network(
                                      _qrImageUrl!,
                                      width: 260,
                                      height: 260,
                                      fit: BoxFit.contain,
                                    ),
                            ),
                          if (_errorMessage != null) ...[
                            const SizedBox(height: 12),
                            Text(
                              _errorMessage!,
                              textAlign: TextAlign.center,
                              style: TextStyle(color: livePalette.error, fontSize: 13),
                            ),
                          ],
                          if (_finalizingPayment) ...[
                            const SizedBox(height: 16),
                            const CircularProgressIndicator(),
                            const SizedBox(height: 8),
                            Text(
                              'Confirming payment…',
                              style: TextStyle(color: livePalette.textMuted),
                            ),
                          ],
                        ],
                      ),
                    ),
                  ),
      ),
      bottomNavigationBar: SafeArea(
        child: Padding(
          padding: const EdgeInsets.fromLTRB(16, 8, 16, 12),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Row(
                children: [
                  Text(
                    'Amount due',
                    style: TextStyle(color: livePalette.textMuted, fontSize: 13),
                  ),
                  const Spacer(),
                  Text(
                    _feeLabel,
                    style: TextStyle(
                      fontWeight: FontWeight.w800,
                      fontSize: 18,
                      color: livePalette.text,
                    ),
                  ),
                ],
              ),
              const SizedBox(height: 10),
              Row(
                children: [
                  if (_awaitingQrPayment && _qrImageUrl != null) ...[
                    Expanded(
                      child: OutlinedButton(
                        onPressed: isBusy ? null : _saveQr,
                        child: const Text('Save QR'),
                      ),
                    ),
                    const SizedBox(width: 10),
                  ],
                  Expanded(
                    child: FilledButton(
                      onPressed: (_awaitingQrPayment && _qrImageUrl != null && !isBusy)
                          ? _checkQrPaymentNow
                          : (_errorMessage != null && _qrImageUrl == null && !isBusy)
                              ? _createIntentAndPay
                              : null,
                      child: Text(
                        _finalizingPayment
                            ? 'Confirming…'
                            : (_awaitingQrPayment ? 'Check payment' : 'Pay $_feeLabel'),
                      ),
                    ),
                  ),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }
}
