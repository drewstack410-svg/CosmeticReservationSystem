import 'package:flutter/material.dart';

import '../api/appointments_api.dart';
import '../api/services_api.dart';
import '../config/api_client.dart';
import '../theme/app_palette.dart';
import '../utils/appointment_format.dart';
import '../utils/history_filters.dart';
import '../utils/image_url.dart';
import '../widgets/skeletons/appointment_description_skeleton.dart';

class AppointmentDetailPage extends StatefulWidget {
  const AppointmentDetailPage({
    super.key,
    required this.data,
    this.appointmentId,
    this.imageUrl,
  });

  final Map<String, dynamic> data;
  final String? appointmentId;
  final String? imageUrl;

  static Future<void> open(
    BuildContext context, {
    required Map<String, dynamic> data,
    String? appointmentId,
    String? imageUrl,
  }) {
    return Navigator.of(context).push(
      MaterialPageRoute(
        builder: (_) => AppointmentDetailPage(
          data: data,
          appointmentId: appointmentId,
          imageUrl: imageUrl,
        ),
      ),
    );
  }

  @override
  State<AppointmentDetailPage> createState() => _AppointmentDetailPageState();
}

class _AppointmentDetailPageState extends State<AppointmentDetailPage> {
  Map<String, dynamic>? _matchedService;
  bool _loadingService = true;
  bool _loadingAppointment = false;
  late Map<String, dynamic> _data;

  @override
  void initState() {
    super.initState();
    _data = Map<String, dynamic>.from(widget.data);
    _refreshAppointment();
    _loadServiceDetails();
  }

  String get _appointmentId {
    final fromWidget = widget.appointmentId?.trim() ?? '';
    if (fromWidget.isNotEmpty) return fromWidget;
    return _data['id']?.toString().trim() ?? '';
  }

  /// List/history cards can be stale after staff assigns a specialist.
  Future<void> _refreshAppointment() async {
    final id = _appointmentId;
    if (id.isEmpty) return;

    setState(() => _loadingAppointment = true);
    try {
      final fresh = await fetchAppointment(id);
      if (!mounted || fresh == null) return;
      setState(() {
        _data = {
          ..._data,
          ...fresh,
          'id': fresh['id'] ?? id,
        };
        _loadingAppointment = false;
      });
      await _loadServiceDetails();
    } catch (error) {
      debugPrint('Failed to refresh appointment: $error');
      if (!mounted) return;
      setState(() => _loadingAppointment = false);
    }
  }

  Future<void> _loadServiceDetails() async {
    try {
      final services = await fetchServices();
      if (!mounted) return;
      setState(() {
        _matchedService = findServiceByAppointmentName(
          services,
          _data['service']?.toString(),
        );
        _loadingService = false;
      });
    } catch (_) {
      if (!mounted) return;
      setState(() => _loadingService = false);
    }
  }

  String? get _resolvedImageUrl {
    final direct = normalizeNetworkImageUrl(widget.imageUrl);
    if (direct != null) return direct;
    return normalizeNetworkImageUrl(_matchedService?['imageUrl']?.toString());
  }

  String get _specialistLabel {
    final doctor = _data['doctor']?.toString().trim() ?? '';
    if (doctor.isNotEmpty) return doctor;
    return 'Unassigned';
  }

  String get _timingLabel {
    final at = HistoryFilters.parseAppointmentDateTime(_data);
    if (at == null) {
      return '${_data['date'] ?? '—'} · ${_data['timeSlot'] ?? '—'}';
    }

    final now = DateTime.now();
    if (at.isAfter(now)) return 'Upcoming';
    return 'Past';
  }

  String _statusHelpText(String status) {
    switch (status) {
      case 'approved':
        return 'Your appointment is approved. Please arrive 15 minutes before your visit.';
      case 'rejected':
        return 'This reservation was not approved. Contact the clinic if you need help.';
      case 'cancelled':
        return 'This appointment was cancelled (no-show or did not attend).';
      case 'reschedule':
        return 'This booking was rescheduled. Check the new date and time above.';
      case 'completed':
        return 'This appointment is completed. Payment has been settled in full.';
      case 'pending':
      default:
        return 'Your appointment is pending review. You will be notified once it is approved.';
    }
  }

  @override
  Widget build(BuildContext context) {
    final data = _data;
    final confirmed = data['confirmed'] == true;
    final status = HistoryFilters.normalizeStatus(data);
    final statusLabel = appointmentStatusLabel(confirmed, status: status);
    final statusColor = status == 'completed' || status == 'approved'
        ? livePalette.success
        : status == 'rejected' || status == 'cancelled'
            ? livePalette.error
            : status == 'reschedule'
                ? livePalette.info
                : livePalette.warning;
    final serviceName = data['service']?.toString() ?? 'Appointment';
    final paymentMethod = data['paymentMethod']?.toString();
    final paymentStatus = data['paymentStatus']?.toString();
    final description = _matchedService?['description']?.toString().trim();
    final specialty = _matchedService?['specialty']?.toString().trim();
    final imageUrl = _resolvedImageUrl;

    return Scaffold(
      backgroundColor: livePalette.background,
      appBar: AppBar(
        title: const Text('Appointment details'),
        bottom: PreferredSize(
          preferredSize: const Size.fromHeight(1),
          child: Divider(height: 1, color: livePalette.navbarBorder),
        ),
      ),
      body: SingleChildScrollView(
        padding: const EdgeInsets.fromLTRB(16, 16, 16, 24),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            if (imageUrl != null)
              ClipRRect(
                borderRadius: BorderRadius.circular(12),
                child: Image.network(
                  imageUrl,
                  height: 160,
                  width: double.infinity,
                  fit: BoxFit.cover,
                  errorBuilder: (_, __, ___) =>
                      const _AppointmentImageFallback(height: 160),
                ),
              )
            else
              const _AppointmentImageFallback(height: 160),
            const SizedBox(height: 16),
            Row(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Expanded(
                  child: Text(
                    serviceName,
                    style: TextStyle(
                      fontSize: 22,
                      fontWeight: FontWeight.w700,
                      color: livePalette.text,
                      height: 1.2,
                    ),
                  ),
                ),
                const SizedBox(width: 12),
                _StatusChip(
                  label: statusLabel,
                  color: statusColor,
                ),
              ],
            ),
            if (specialty != null && specialty.isNotEmpty) ...[
              const SizedBox(height: 6),
              Text(
                specialty,
                style: TextStyle(
                  fontSize: 13,
                  fontWeight: FontWeight.w600,
                  color: livePalette.primary,
                ),
              ),
            ],
            const SizedBox(height: 16),
            _DetailPanel(
              children: [
                _DetailRow(
                  icon: Icons.person_outline,
                  label: 'Specialist',
                  value: _loadingAppointment && _specialistLabel == 'Unassigned'
                      ? 'Loading…'
                      : _specialistLabel,
                ),
                if (data['adminRemark']?.toString().trim().isNotEmpty == true)
                  _DetailRow(
                    icon: Icons.notes_outlined,
                    label: 'Admin remark',
                    value: data['adminRemark'].toString().trim(),
                  ),
                _DetailRow(
                  icon: Icons.calendar_today_outlined,
                  label: 'Date',
                  value: data['date']?.toString() ?? '—',
                ),
                _DetailRow(
                  icon: Icons.schedule_outlined,
                  label: 'Time',
                  value: data['timeSlot']?.toString() ?? '—',
                ),
                _DetailRow(
                  icon: Icons.timelapse_outlined,
                  label: 'Timing',
                  value: _timingLabel,
                ),
                _DetailRow(
                  icon: Icons.badge_outlined,
                  label: 'Patient',
                  value: data['name']?.toString() ?? '—',
                ),
                _DetailRow(
                  icon: Icons.email_outlined,
                  label: 'Email',
                  value: data['email']?.toString() ?? '—',
                ),
                if (data['phone']?.toString().trim().isNotEmpty == true)
                  _DetailRow(
                    icon: Icons.phone_outlined,
                    label: 'Phone',
                    value: data['phone']?.toString() ?? '—',
                  ),
                _DetailRow(
                  icon: Icons.payments_outlined,
                  label: 'Payment',
                  value: appointmentPaymentLabel(paymentMethod),
                ),
                if (paymentStatus != null && paymentStatus.trim().isNotEmpty)
                  _DetailRow(
                    icon: Icons.receipt_long_outlined,
                    label: 'Payment status',
                    value: appointmentPaymentStatusLabel(paymentStatus),
                  ),
                ...appointmentReceiptLines(data).map(
                  (line) => _DetailRow(
                    icon: Icons.receipt_long_outlined,
                    label: line.label,
                    value: line.amount < 0
                        ? '−${formatAppointmentAmount(line.amount.abs())}'
                        : formatAppointmentAmount(line.amount),
                  ),
                ),
                ..._healthAnswerRows(data),
              ],
            ),
            const SizedBox(height: 16),
            Text(
              'About this service',
              style: TextStyle(
                fontSize: 15,
                fontWeight: FontWeight.w600,
                color: livePalette.text,
              ),
            ),
            const SizedBox(height: 8),
            DecoratedBox(
              decoration: BoxDecoration(
                color: livePalette.paper,
                borderRadius: BorderRadius.circular(12),
                border: Border.all(color: livePalette.border),
              ),
              child: Padding(
                padding: const EdgeInsets.all(14),
                child: _loadingService
                    ? const AppointmentDescriptionSkeleton()
                    : Text(
                        description?.isNotEmpty == true
                            ? description!
                            : 'No service description is available for this appointment.',
                        style: TextStyle(
                          fontSize: 13,
                          height: 1.55,
                          color: livePalette.textMuted,
                        ),
                      ),
              ),
            ),
            const SizedBox(height: 16),
            DecoratedBox(
              decoration: BoxDecoration(
                color: livePalette.info.withValues(alpha: 0.08),
                borderRadius: BorderRadius.circular(12),
                border: Border.all(color: livePalette.info.withValues(alpha: 0.2)),
              ),
              child: Padding(
                padding: const EdgeInsets.all(14),
                child: Row(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Icon(Icons.info_outline, size: 18, color: livePalette.info),
                    const SizedBox(width: 10),
                    Expanded(
                      child: Text(
                        _statusHelpText(status),
                        style: TextStyle(
                          fontSize: 12,
                          height: 1.45,
                          color: livePalette.textMuted,
                        ),
                      ),
                    ),
                  ],
                ),
              ),
            ),
            if (status == 'completed' && widget.appointmentId != null) ...[
              const SizedBox(height: 16),
              _RateUsCard(
                appointmentId: widget.appointmentId!,
                rating: data['rating'] is num ? (data['rating'] as num).round() : int.tryParse('${data['rating'] ?? ''}'),
                comment: data['reviewComment']?.toString() ?? '',
                onSubmitted: (updated) {
                  setState(() {
                    _data = {..._data, ...updated};
                  });
                },
              ),
            ],
          ],
        ),
      ),
    );
  }
}

List<Widget> _healthAnswerRows(Map<String, dynamic> data) {
  final saved = data['healthQuestionnaire'];
  if (saved is! Map || saved['answers'] is! List) return const [];
  return [
    for (final item in saved['answers'] as List)
      if (item is Map)
        _DetailRow(
          icon: Icons.health_and_safety_outlined,
          label: item['label']?.toString() ?? 'Health',
          value: () {
            final answer = item['answer']?.toString().toLowerCase() == 'yes' ? 'Yes' : 'No';
            final details = item['details']?.toString().trim() ?? '';
            return details.isEmpty ? answer : '$answer — $details';
          }(),
        ),
  ];
}

class _RateUsCard extends StatefulWidget {
  const _RateUsCard({
    required this.appointmentId,
    required this.onSubmitted,
    this.rating,
    this.comment = '',
  });

  final String appointmentId;
  final int? rating;
  final String comment;
  final ValueChanged<Map<String, dynamic>> onSubmitted;

  @override
  State<_RateUsCard> createState() => _RateUsCardState();
}

class _RateUsCardState extends State<_RateUsCard> {
  int _rating = 0;
  late final TextEditingController _commentController;
  bool _saving = false;

  @override
  void initState() {
    super.initState();
    _commentController = TextEditingController();
  }

  @override
  void dispose() {
    _commentController.dispose();
    super.dispose();
  }

  Future<void> _submit() async {
    if (_rating < 1 || _saving) return;
    setState(() => _saving = true);
    try {
      final updated = await submitAppointmentReview(
        widget.appointmentId,
        rating: _rating,
        comment: _commentController.text.trim(),
      );
      if (!mounted) return;
      widget.onSubmitted(updated);
    } on ApiException catch (error) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(error.message)),
      );
    } catch (_) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Failed to send your feedback.')),
      );
    } finally {
      if (mounted) setState(() => _saving = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final savedRating = widget.rating;
    if (savedRating != null && savedRating >= 1) {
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
                'Rate Us!',
                style: TextStyle(
                  fontSize: 16,
                  fontWeight: FontWeight.w700,
                  color: livePalette.text,
                ),
              ),
              const SizedBox(height: 6),
              Row(
                children: List.generate(5, (index) {
                  final filled = index < savedRating;
                  return Icon(
                    filled ? Icons.star : Icons.star_border,
                    color: const Color(0xFFF5A524),
                    size: 22,
                  );
                }),
              ),
              if (widget.comment.trim().isNotEmpty) ...[
                const SizedBox(height: 8),
                Text(
                  widget.comment.trim(),
                  style: TextStyle(fontSize: 13, color: livePalette.textMuted, height: 1.4),
                ),
              ],
            ],
          ),
        ),
      );
    }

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
              'Rate Us! ⭐⭐⭐⭐⭐',
              style: TextStyle(
                fontSize: 16,
                fontWeight: FontWeight.w700,
                color: livePalette.text,
              ),
            ),
            const SizedBox(height: 4),
            Text(
              'How was your procedure? Your feedback helps the clinic.',
              style: TextStyle(fontSize: 13, color: livePalette.textMuted, height: 1.4),
            ),
            const SizedBox(height: 8),
            Row(
              children: List.generate(5, (index) {
                final value = index + 1;
                final filled = value <= _rating;
                return IconButton(
                  onPressed: _saving ? null : () => setState(() => _rating = value),
                  icon: Icon(
                    filled ? Icons.star : Icons.star_border,
                    color: const Color(0xFFF5A524),
                  ),
                );
              }),
            ),
            TextField(
              controller: _commentController,
              minLines: 3,
              maxLines: 5,
              maxLength: 1000,
              decoration: const InputDecoration(
                labelText: 'Comments',
                hintText: 'Tell us about your visit',
                alignLabelWithHint: true,
              ),
            ),
            const SizedBox(height: 8),
            SizedBox(
              width: double.infinity,
              child: ElevatedButton(
                onPressed: _rating < 1 || _saving ? null : _submit,
                child: Text(_saving ? 'Sending…' : 'Submit feedback'),
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _DetailPanel extends StatelessWidget {
  const _DetailPanel({required this.children});

  final List<Widget> children;

  @override
  Widget build(BuildContext context) {
    return DecoratedBox(
      decoration: BoxDecoration(
        color: livePalette.paper,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: livePalette.border),
      ),
      child: Padding(
        padding: const EdgeInsets.fromLTRB(14, 8, 14, 8),
        child: Column(children: children),
      ),
    );
  }
}

class _DetailRow extends StatelessWidget {
  const _DetailRow({
    required this.icon,
    required this.label,
    required this.value,
  });

  final IconData icon;
  final String label;
  final String value;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.symmetric(vertical: 8),
      child: Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Icon(icon, size: 18, color: livePalette.primary),
          const SizedBox(width: 10),
          SizedBox(
            width: 92,
            child: Text(
              label,
              style: TextStyle(
                fontSize: 12,
                fontWeight: FontWeight.w600,
                color: livePalette.textMuted,
              ),
            ),
          ),
          Expanded(
            child: Text(
              value,
              style: TextStyle(
                fontSize: 13,
                color: livePalette.text,
                height: 1.35,
              ),
            ),
          ),
        ],
      ),
    );
  }
}

class _StatusChip extends StatelessWidget {
  const _StatusChip({
    required this.label,
    required this.color,
  });

  final String label;
  final Color color;

  @override
  Widget build(BuildContext context) {
    return DecoratedBox(
      decoration: BoxDecoration(
        color: color.withValues(alpha: 0.12),
        borderRadius: BorderRadius.circular(999),
        border: Border.all(color: color.withValues(alpha: 0.25)),
      ),
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 5),
        child: Text(
          label,
          style: TextStyle(
            fontSize: 11,
            fontWeight: FontWeight.w700,
            color: color,
          ),
        ),
      ),
    );
  }
}

class _AppointmentImageFallback extends StatelessWidget {
  const _AppointmentImageFallback({required this.height});

  final double height;

  @override
  Widget build(BuildContext context) {
    return Container(
      height: height,
      decoration: BoxDecoration(
        color: livePalette.backgroundAlt,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: livePalette.border),
      ),
      child: Center(
        child: Icon(
          Icons.medical_services_outlined,
          size: 40,
          color: livePalette.textMuted.withValues(alpha: 0.55),
        ),
      ),
    );
  }
}
