import 'package:flutter/material.dart';

import '../api/appointments_api.dart';
import '../api/services_api.dart';
import '../config/api_client.dart';
import '../screens/appointment_detail_page.dart';
import '../theme/app_palette.dart';
import '../utils/appointment_format.dart';
import '../utils/history_filters.dart';
import '../utils/image_url.dart';
import '../widgets/history_filters_bar.dart';
import '../widgets/skeletons/skeletons.dart';

class HistoryPage extends StatefulWidget {
  const HistoryPage({super.key, required this.userUid});

  final String userUid;

  @override
  State<HistoryPage> createState() => _HistoryPageState();
}

class _HistoryPageState extends State<HistoryPage> {
  final _searchController = TextEditingController();

  bool _loading = true;
  String? _error;
  List<Map<String, dynamic>> _appointments = [];
  Map<String, String> _serviceImages = {};
  String _searchQuery = '';
  HistoryStatusFilter _statusFilter = HistoryStatusFilter.all;
  HistoryPaymentFilter _paymentFilter = HistoryPaymentFilter.all;
  HistoryTimeFilter _timeFilter = HistoryTimeFilter.all;

  @override
  void initState() {
    super.initState();
    _load();
  }

  @override
  void dispose() {
    _searchController.dispose();
    super.dispose();
  }

  Future<void> _load() async {
    setState(() {
      _loading = true;
      _error = null;
    });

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
        _appointments = appointments;
        _serviceImages = buildServiceImageMap(services);
        _loading = false;
      });
    } on ApiException catch (e) {
      if (!mounted) return;
      setState(() {
        _error = e.message;
        _loading = false;
      });
    } catch (_) {
      if (!mounted) return;
      setState(() {
        _error = 'Failed to load appointments.';
        _loading = false;
      });
    }
  }

  bool get _hasActiveFilters => HistoryFilters.hasActiveFilters(
        searchQuery: _searchQuery,
        status: _statusFilter,
        payment: _paymentFilter,
        time: _timeFilter,
      );

  void _clearFilters() {
    _searchController.clear();
    setState(() {
      _searchQuery = '';
      _statusFilter = HistoryStatusFilter.all;
      _paymentFilter = HistoryPaymentFilter.all;
      _timeFilter = HistoryTimeFilter.all;
    });
  }

  List<Map<String, dynamic>> get _filteredAppointments {
    return _appointments
        .where(
          (data) => HistoryFilters.matchesAll(
            data,
            searchQuery: _searchQuery,
            status: _statusFilter,
            payment: _paymentFilter,
            time: _timeFilter,
          ),
        )
        .toList();
  }

  Widget _buildEmptyState({
    required IconData icon,
    required String title,
    required String subtitle,
    Widget? action,
  }) {
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(24),
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Icon(icon, size: 48, color: livePalette.textMuted),
            const SizedBox(height: 12),
            Text(
              title,
              style: TextStyle(
                fontSize: 16,
                fontWeight: FontWeight.w600,
                color: livePalette.text,
              ),
            ),
            const SizedBox(height: 6),
            Text(
              subtitle,
              textAlign: TextAlign.center,
              style: TextStyle(color: livePalette.textMuted),
            ),
            if (action != null) ...[
              const SizedBox(height: 16),
              action,
            ],
          ],
        ),
      ),
    );
  }

  String? _imageUrlForService(String? serviceField) {
    return serviceImageUrlForNames(_serviceImages, serviceField);
  }

  Widget _buildHistoryList(List<Map<String, dynamic>> docs) {
    return RefreshIndicator(
      onRefresh: _load,
      color: livePalette.primary,
      child: ListView.builder(
        physics: const AlwaysScrollableScrollPhysics(),
        padding: const EdgeInsets.fromLTRB(12, 12, 12, 16),
        itemCount: docs.length,
        itemBuilder: (context, index) {
          final data = docs[index];
          final id = data['id']?.toString();
          final confirmed = data['confirmed'] == true;
          final status = data['status']?.toString().toLowerCase() ?? '';
          final hasReview = data['rating'] is num && (data['rating'] as num) >= 1;
          final paymentMethod = data['paymentMethod']?.toString().trim();
          final serviceName = data['service']?.toString() ?? 'Appointment';
          final imageUrl = normalizeNetworkImageUrl(
            _imageUrlForService(serviceName),
          );

          return Padding(
            padding: const EdgeInsets.only(bottom: 12),
            child: Material(
              color: livePalette.paper,
              borderRadius: BorderRadius.circular(12),
              clipBehavior: Clip.antiAlias,
              child: InkWell(
                onTap: () => AppointmentDetailPage.open(
                  context,
                  appointmentId: id,
                  data: data,
                  imageUrl: imageUrl,
                ),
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
                            width: 88,
                            child: imageUrl != null
                                ? Image.network(
                                    imageUrl,
                                    fit: BoxFit.cover,
                                    errorBuilder: (_, __, ___) =>
                                        const _HistoryServiceImageFallback(),
                                  )
                                : const _HistoryServiceImageFallback(),
                          ),
                        ),
                        Expanded(
                          child: Padding(
                            padding: const EdgeInsets.fromLTRB(12, 12, 8, 12),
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
                                          fontSize: 15,
                                          fontWeight: FontWeight.w700,
                                          color: livePalette.text,
                                        ),
                                      ),
                                    ),
                                    const SizedBox(width: 8),
                                    Text(
                                      appointmentStatusLabel(confirmed),
                                      style: TextStyle(
                                        fontSize: 11,
                                        fontWeight: FontWeight.w600,
                                        letterSpacing: 0.3,
                                        color: confirmed
                                            ? livePalette.success
                                            : livePalette.warning,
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
                                    fontSize: 14,
                                    color: livePalette.textMuted,
                                  ),
                                ),
                                const SizedBox(height: 6),
                                Text(
                                  '${data['date'] ?? '—'} · ${data['timeSlot'] ?? '—'}',
                                  style: TextStyle(
                                    fontSize: 13,
                                    color: livePalette.textMuted,
                                  ),
                                ),
                                if (paymentMethod != null &&
                                    paymentMethod.isNotEmpty) ...[
                                  const SizedBox(height: 6),
                                  Text(
                                    appointmentPaymentLabel(paymentMethod),
                                    style: TextStyle(
                                      fontSize: 12,
                                      color: livePalette.textMuted,
                                    ),
                                  ),
                                ],
                                if (status == 'completed' && !hasReview) ...[
                                  const SizedBox(height: 8),
                                  Text(
                                    'Rate Us! ⭐⭐⭐⭐⭐',
                                    style: TextStyle(
                                      fontSize: 12,
                                      fontWeight: FontWeight.w700,
                                      color: livePalette.primary,
                                    ),
                                  ),
                                ],
                              ],
                            ),
                          ),
                        ),
                      ],
                    ),
                  ),
                ),
              ),
            ),
          );
        },
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    if (_loading) {
      return const HistoryPageSkeleton();
    }

    if (_error != null) {
      return Center(
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Icon(Icons.error_outline, size: 40, color: livePalette.textMuted),
              const SizedBox(height: 12),
              Text(
                _error!,
                textAlign: TextAlign.center,
                style: TextStyle(color: livePalette.textMuted),
              ),
              const SizedBox(height: 16),
              OutlinedButton(onPressed: _load, child: const Text('Retry')),
            ],
          ),
        ),
      );
    }

    final filteredDocs = _filteredAppointments;

    return Column(
      crossAxisAlignment: CrossAxisAlignment.stretch,
      children: [
        HistoryFiltersBar(
          searchController: _searchController,
          statusFilter: _statusFilter,
          paymentFilter: _paymentFilter,
          timeFilter: _timeFilter,
          onSearchChanged: (value) => setState(() => _searchQuery = value),
          onStatusChanged: (value) => setState(() => _statusFilter = value),
          onPaymentChanged: (value) => setState(() => _paymentFilter = value),
          onTimeChanged: (value) => setState(() => _timeFilter = value),
          onClearFilters: _clearFilters,
          hasActiveFilters: _hasActiveFilters,
        ),
        Divider(height: 1, color: livePalette.border),
        Expanded(
          child: _appointments.isEmpty
              ? RefreshIndicator(
                  onRefresh: _load,
                  color: livePalette.primary,
                  child: ListView(
                    physics: const AlwaysScrollableScrollPhysics(),
                    children: [
                      SizedBox(
                        height: MediaQuery.sizeOf(context).height * 0.45,
                        child: _buildEmptyState(
                          icon: Icons.history,
                          title: 'No appointments yet.',
                          subtitle: 'Your past bookings will appear here.',
                        ),
                      ),
                    ],
                  ),
                )
              : filteredDocs.isEmpty
                  ? _buildEmptyState(
                      icon: Icons.filter_alt_off_outlined,
                      title: 'No matching appointments.',
                      subtitle: 'Try adjusting your search or filters.',
                      action: TextButton(
                        onPressed: _clearFilters,
                        child: const Text('Clear filters'),
                      ),
                    )
                  : _buildHistoryList(filteredDocs),
        ),
      ],
    );
  }
}

class _HistoryServiceImageFallback extends StatelessWidget {
  const _HistoryServiceImageFallback();

  @override
  Widget build(BuildContext context) {
    return ColoredBox(
      color: livePalette.backgroundAlt,
      child: Center(
        child: Icon(
          Icons.medical_services_outlined,
          size: 28,
          color: livePalette.textMuted.withValues(alpha: 0.55),
        ),
      ),
    );
  }
}
