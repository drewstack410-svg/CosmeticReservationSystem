import 'package:flutter/material.dart';

import '../api/appointments_api.dart';
import '../api/services_api.dart';
import '../theme/app_palette.dart';
import '../utils/appointment_format.dart';
import '../utils/history_filters.dart';
import '../utils/image_url.dart';
import '../screens/appointment_detail_page.dart';
import 'skeletons/skeleton_bone.dart';

class UpcomingAppointmentsSection extends StatefulWidget {
  const UpcomingAppointmentsSection({
    super.key,
    required this.userUid,
    this.onViewMore,
    this.previewLimit = 1,
  });

  final String userUid;
  final VoidCallback? onViewMore;
  final int previewLimit;

  @override
  State<UpcomingAppointmentsSection> createState() =>
      _UpcomingAppointmentsSectionState();
}

class _UpcomingAppointmentsSectionState extends State<UpcomingAppointmentsSection> {
  bool _loading = true;
  List<Map<String, dynamic>> _upcoming = [];
  Map<String, String> _serviceImages = {};

  @override
  void initState() {
    super.initState();
    _load();
  }

  @override
  void didUpdateWidget(covariant UpcomingAppointmentsSection oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (oldWidget.userUid != widget.userUid) {
      _load();
    }
  }

  Future<void> _load() async {
    setState(() => _loading = true);
    try {
      final results = await Future.wait<Object?>([
        fetchAppointments(),
        fetchServices(),
      ]);
      final appointments = List<Map<String, dynamic>>.from(
        results[0] as List,
      );
      final services = List<Map<String, dynamic>>.from(results[1] as List);

      if (!mounted) return;
      setState(() {
        _serviceImages = buildServiceImageMap(services);
        _upcoming = _upcomingFrom(appointments);
        _loading = false;
      });
    } catch (_) {
      if (!mounted) return;
      setState(() {
        _upcoming = [];
        _loading = false;
      });
    }
  }

  List<Map<String, dynamic>> _upcomingFrom(List<Map<String, dynamic>> docs) {
    final now = DateTime.now();
    final upcoming = docs.where((data) {
      final at = HistoryFilters.parseAppointmentDateTime(data);
      return at != null && at.isAfter(now);
    }).toList();

    upcoming.sort((a, b) {
      final aAt = HistoryFilters.parseAppointmentDateTime(a);
      final bAt = HistoryFilters.parseAppointmentDateTime(b);
      if (aAt != null && bAt != null) return aAt.compareTo(bAt);
      return 0;
    });

    return upcoming;
  }

  String? _imageUrlForService(String? serviceField) {
    return serviceImageUrlForNames(_serviceImages, serviceField);
  }

  @override
  Widget build(BuildContext context) {
    if (_loading) {
      return const _UpcomingSectionSkeleton();
    }

    if (_upcoming.isEmpty) {
      return const SizedBox.shrink();
    }

    final preview = _upcoming.take(widget.previewLimit).toList();
    final nextAppointment = preview.first;
    final hasMore = _upcoming.length > 1;
    final imageUrl = normalizeNetworkImageUrl(
      _imageUrlForService(nextAppointment['service']?.toString()),
    );

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        Row(
          children: [
            Expanded(
              child: Text(
                'Upcoming appointment',
                style: TextStyle(
                  fontSize: 15,
                  fontWeight: FontWeight.w600,
                  color: livePalette.text,
                  letterSpacing: 0.2,
                ),
              ),
            ),
            TextButton(
              onPressed: widget.onViewMore,
              style: TextButton.styleFrom(
                foregroundColor: livePalette.primary,
                padding: const EdgeInsets.symmetric(horizontal: 8),
                minimumSize: Size.zero,
                tapTargetSize: MaterialTapTargetSize.shrinkWrap,
              ),
              child: Text(
                hasMore ? 'View more (${_upcoming.length})' : 'View more',
                style: const TextStyle(
                  fontSize: 13,
                  fontWeight: FontWeight.w600,
                ),
              ),
            ),
          ],
        ),
        const SizedBox(height: 10),
        _UpcomingAppointmentCard(
          data: nextAppointment,
          imageUrl: imageUrl,
          onTap: () => AppointmentDetailPage.open(
            context,
            appointmentId: nextAppointment['id']?.toString(),
            data: nextAppointment,
            imageUrl: imageUrl,
          ),
        ),
        const SizedBox(height: 8),
      ],
    );
  }
}

class _UpcomingAppointmentCard extends StatelessWidget {
  const _UpcomingAppointmentCard({
    required this.data,
    required this.imageUrl,
    required this.onTap,
  });

  final Map<String, dynamic> data;
  final String? imageUrl;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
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

    return Material(
      color: livePalette.paper,
      borderRadius: BorderRadius.circular(12),
      clipBehavior: Clip.antiAlias,
      child: InkWell(
        onTap: onTap,
        child: DecoratedBox(
          decoration: BoxDecoration(
            border: Border.all(color: livePalette.border),
            borderRadius: BorderRadius.circular(12),
          ),
          child: IntrinsicHeight(
            child: Row(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                ClipRRect(
                  borderRadius: const BorderRadius.horizontal(
                    left: Radius.circular(11),
                  ),
                  child: SizedBox(
                    width: 76,
                    child: imageUrl != null
                        ? Image.network(
                            imageUrl!,
                            fit: BoxFit.cover,
                            errorBuilder: (_, __, ___) =>
                                const _UpcomingServiceImageFallback(),
                          )
                        : const _UpcomingServiceImageFallback(),
                  ),
                ),
                Expanded(
                  child: Padding(
                    padding: const EdgeInsets.fromLTRB(12, 12, 12, 12),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Row(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Expanded(
                              child: Text(
                                serviceName,
                                maxLines: 2,
                                overflow: TextOverflow.ellipsis,
                                style: TextStyle(
                                  fontSize: 14,
                                  fontWeight: FontWeight.w700,
                                  color: livePalette.text,
                                ),
                              ),
                            ),
                            const SizedBox(width: 8),
                            Text(
                              statusLabel,
                              style: TextStyle(
                                fontSize: 11,
                                fontWeight: FontWeight.w600,
                                color: statusColor,
                              ),
                            ),
                          ],
                        ),
                        const SizedBox(height: 4),
                        Text(
                          data['doctor']?.toString() ?? '—',
                          maxLines: 1,
                          overflow: TextOverflow.ellipsis,
                          style: TextStyle(
                            fontSize: 13,
                            color: livePalette.textMuted,
                          ),
                        ),
                        const SizedBox(height: 4),
                        Text(
                          '${data['date'] ?? '—'} · ${data['timeSlot'] ?? '—'}',
                          style: TextStyle(
                            fontSize: 12,
                            color: livePalette.textMuted,
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}

class _UpcomingServiceImageFallback extends StatelessWidget {
  const _UpcomingServiceImageFallback();

  @override
  Widget build(BuildContext context) {
    return ColoredBox(
      color: livePalette.backgroundAlt,
      child: Center(
        child: Icon(
          Icons.medical_services_outlined,
          size: 24,
          color: livePalette.textMuted.withValues(alpha: 0.55),
        ),
      ),
    );
  }
}

class _UpcomingSectionSkeleton extends StatelessWidget {
  const _UpcomingSectionSkeleton();

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        const SkeletonBone(width: 160, height: 16),
        const SizedBox(height: 10),
        SkeletonBone(
          height: 88,
          borderRadius: BorderRadius.circular(12),
        ),
        const SizedBox(height: 8),
      ],
    );
  }
}
