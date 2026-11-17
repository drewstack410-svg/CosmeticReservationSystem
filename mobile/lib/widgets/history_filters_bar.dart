import 'package:flutter/material.dart';

import '../../theme/app_palette.dart';
import '../../utils/history_filters.dart';

enum _HistoryFilterAction {
  statusAll,
  statusPending,
  statusApproved,
  statusRejected,
  statusCancelled,
  statusReschedule,
  statusCompleted,
  paymentAll,
  paymentCash,
  paymentOnline,
  timeAll,
  timeUpcoming,
  timePast,
  clear,
}

class HistoryFiltersBar extends StatefulWidget {
  const HistoryFiltersBar({
    super.key,
    required this.searchController,
    required this.statusFilter,
    required this.paymentFilter,
    required this.timeFilter,
    required this.onStatusChanged,
    required this.onPaymentChanged,
    required this.onTimeChanged,
    required this.onSearchChanged,
    required this.onClearFilters,
    required this.hasActiveFilters,
  });

  final TextEditingController searchController;
  final HistoryStatusFilter statusFilter;
  final HistoryPaymentFilter paymentFilter;
  final HistoryTimeFilter timeFilter;
  final ValueChanged<HistoryStatusFilter> onStatusChanged;
  final ValueChanged<HistoryPaymentFilter> onPaymentChanged;
  final ValueChanged<HistoryTimeFilter> onTimeChanged;
  final ValueChanged<String> onSearchChanged;
  final VoidCallback onClearFilters;
  final bool hasActiveFilters;

  @override
  State<HistoryFiltersBar> createState() => _HistoryFiltersBarState();
}

class _HistoryFiltersBarState extends State<HistoryFiltersBar> {
  @override
  void initState() {
    super.initState();
    widget.searchController.addListener(_onSearchChanged);
  }

  @override
  void dispose() {
    widget.searchController.removeListener(_onSearchChanged);
    super.dispose();
  }

  void _onSearchChanged() {
    if (mounted) setState(() {});
  }

  String get _filterLabel {
    final parts = <String>[];
    if (widget.statusFilter != HistoryStatusFilter.all) {
      parts.add(_statusLabel(widget.statusFilter));
    }
    if (widget.paymentFilter != HistoryPaymentFilter.all) {
      parts.add(_paymentLabel(widget.paymentFilter));
    }
    if (widget.timeFilter != HistoryTimeFilter.all) {
      parts.add(_timeLabel(widget.timeFilter));
    }
    if (parts.isEmpty) return 'Filters';
    return parts.join(' · ');
  }

  String _statusLabel(HistoryStatusFilter value) {
    switch (value) {
      case HistoryStatusFilter.all:
        return 'All';
      case HistoryStatusFilter.pending:
        return 'Pending';
      case HistoryStatusFilter.approved:
        return 'Approved';
      case HistoryStatusFilter.rejected:
        return 'Rejected';
      case HistoryStatusFilter.cancelled:
        return 'Cancelled';
      case HistoryStatusFilter.reschedule:
        return 'Reschedule';
      case HistoryStatusFilter.completed:
        return 'Completed';
    }
  }

  String _paymentLabel(HistoryPaymentFilter value) {
    switch (value) {
      case HistoryPaymentFilter.all:
        return 'All';
      case HistoryPaymentFilter.cash:
        return 'Cash';
      case HistoryPaymentFilter.online:
        return 'Online';
    }
  }

  String _timeLabel(HistoryTimeFilter value) {
    switch (value) {
      case HistoryTimeFilter.all:
        return 'All';
      case HistoryTimeFilter.upcoming:
        return 'Upcoming';
      case HistoryTimeFilter.past:
        return 'Past';
    }
  }

  void _handleAction(_HistoryFilterAction action) {
    switch (action) {
      case _HistoryFilterAction.statusAll:
        widget.onStatusChanged(HistoryStatusFilter.all);
      case _HistoryFilterAction.statusPending:
        widget.onStatusChanged(HistoryStatusFilter.pending);
      case _HistoryFilterAction.statusApproved:
        widget.onStatusChanged(HistoryStatusFilter.approved);
      case _HistoryFilterAction.statusRejected:
        widget.onStatusChanged(HistoryStatusFilter.rejected);
      case _HistoryFilterAction.statusCancelled:
        widget.onStatusChanged(HistoryStatusFilter.cancelled);
      case _HistoryFilterAction.statusReschedule:
        widget.onStatusChanged(HistoryStatusFilter.reschedule);
      case _HistoryFilterAction.statusCompleted:
        widget.onStatusChanged(HistoryStatusFilter.completed);
      case _HistoryFilterAction.paymentAll:
        widget.onPaymentChanged(HistoryPaymentFilter.all);
      case _HistoryFilterAction.paymentCash:
        widget.onPaymentChanged(HistoryPaymentFilter.cash);
      case _HistoryFilterAction.paymentOnline:
        widget.onPaymentChanged(HistoryPaymentFilter.online);
      case _HistoryFilterAction.timeAll:
        widget.onTimeChanged(HistoryTimeFilter.all);
      case _HistoryFilterAction.timeUpcoming:
        widget.onTimeChanged(HistoryTimeFilter.upcoming);
      case _HistoryFilterAction.timePast:
        widget.onTimeChanged(HistoryTimeFilter.past);
      case _HistoryFilterAction.clear:
        widget.onClearFilters();
    }
  }

  PopupMenuItem<_HistoryFilterAction> _menuHeader(String label) {
    return PopupMenuItem<_HistoryFilterAction>(
      enabled: false,
      height: 32,
      child: Text(
        label,
        style: TextStyle(
          fontSize: 11,
          fontWeight: FontWeight.w700,
          color: livePalette.textMuted,
          letterSpacing: 0.4,
        ),
      ),
    );
  }

  PopupMenuItem<_HistoryFilterAction> _menuItem({
    required _HistoryFilterAction value,
    required String label,
    required bool selected,
  }) {
    return PopupMenuItem<_HistoryFilterAction>(
      value: value,
      height: 40,
      child: Row(
        children: [
          Expanded(
            child: Text(
              label,
              style: TextStyle(
                fontSize: 13,
                fontWeight: selected ? FontWeight.w700 : FontWeight.w500,
                color: selected ? livePalette.primary : livePalette.text,
              ),
            ),
          ),
          if (selected)
            Icon(Icons.check, size: 16, color: livePalette.primary),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.fromLTRB(12, 8, 12, 0),
      child: Row(
        children: [
          Expanded(
            child: TextField(
              controller: widget.searchController,
              onChanged: widget.onSearchChanged,
              decoration: InputDecoration(
                hintText: 'Search appointments',
                prefixIcon: Icon(Icons.search, color: livePalette.textMuted),
                isDense: true,
                filled: true,
                fillColor: livePalette.paper,
                contentPadding: const EdgeInsets.symmetric(horizontal: 12, vertical: 12),
                border: OutlineInputBorder(
                  borderRadius: BorderRadius.circular(8),
                  borderSide: BorderSide(color: livePalette.border),
                ),
                enabledBorder: OutlineInputBorder(
                  borderRadius: BorderRadius.circular(8),
                  borderSide: BorderSide(color: livePalette.border),
                ),
                focusedBorder: OutlineInputBorder(
                  borderRadius: BorderRadius.circular(8),
                  borderSide: BorderSide(color: livePalette.primary, width: 1.5),
                ),
              ),
            ),
          ),
          const SizedBox(width: 8),
          PopupMenuButton<_HistoryFilterAction>(
            onSelected: _handleAction,
            offset: const Offset(0, 40),
            shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(10)),
            itemBuilder: (context) => [
              _menuHeader('Status'),
              _menuItem(
                value: _HistoryFilterAction.statusAll,
                label: 'All statuses',
                selected: widget.statusFilter == HistoryStatusFilter.all,
              ),
              _menuItem(
                value: _HistoryFilterAction.statusPending,
                label: 'Pending',
                selected: widget.statusFilter == HistoryStatusFilter.pending,
              ),
              _menuItem(
                value: _HistoryFilterAction.statusApproved,
                label: 'Approved',
                selected: widget.statusFilter == HistoryStatusFilter.approved,
              ),
              _menuItem(
                value: _HistoryFilterAction.statusRejected,
                label: 'Rejected',
                selected: widget.statusFilter == HistoryStatusFilter.rejected,
              ),
              _menuItem(
                value: _HistoryFilterAction.statusCancelled,
                label: 'Cancelled',
                selected: widget.statusFilter == HistoryStatusFilter.cancelled,
              ),
              _menuItem(
                value: _HistoryFilterAction.statusReschedule,
                label: 'Reschedule',
                selected: widget.statusFilter == HistoryStatusFilter.reschedule,
              ),
              _menuItem(
                value: _HistoryFilterAction.statusCompleted,
                label: 'Completed',
                selected: widget.statusFilter == HistoryStatusFilter.completed,
              ),
              const PopupMenuDivider(),
              _menuHeader('Payment'),
              _menuItem(
                value: _HistoryFilterAction.paymentAll,
                label: 'All payments',
                selected: widget.paymentFilter == HistoryPaymentFilter.all,
              ),
              _menuItem(
                value: _HistoryFilterAction.paymentCash,
                label: 'Cash',
                selected: widget.paymentFilter == HistoryPaymentFilter.cash,
              ),
              _menuItem(
                value: _HistoryFilterAction.paymentOnline,
                label: 'Online',
                selected: widget.paymentFilter == HistoryPaymentFilter.online,
              ),
              const PopupMenuDivider(),
              _menuHeader('Timing'),
              _menuItem(
                value: _HistoryFilterAction.timeAll,
                label: 'All dates',
                selected: widget.timeFilter == HistoryTimeFilter.all,
              ),
              _menuItem(
                value: _HistoryFilterAction.timeUpcoming,
                label: 'Upcoming',
                selected: widget.timeFilter == HistoryTimeFilter.upcoming,
              ),
              _menuItem(
                value: _HistoryFilterAction.timePast,
                label: 'Past',
                selected: widget.timeFilter == HistoryTimeFilter.past,
              ),
              if (widget.hasActiveFilters) ...[
                const PopupMenuDivider(),
                _menuItem(
                  value: _HistoryFilterAction.clear,
                  label: 'Clear filters',
                  selected: false,
                ),
              ],
            ],
            child: Container(
              padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 10),
              decoration: BoxDecoration(
                color: livePalette.paper,
                border: Border.all(color: livePalette.border),
                borderRadius: BorderRadius.circular(8),
              ),
              child: Row(
                mainAxisSize: MainAxisSize.min,
                children: [
                  Icon(Icons.tune, size: 16, color: livePalette.primary),
                  const SizedBox(width: 4),
                  ConstrainedBox(
                    constraints: const BoxConstraints(maxWidth: 88),
                    child: Text(
                      _filterLabel,
                      maxLines: 1,
                      overflow: TextOverflow.ellipsis,
                      style: TextStyle(
                        fontSize: 12,
                        fontWeight: FontWeight.w600,
                        color: livePalette.text,
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}
