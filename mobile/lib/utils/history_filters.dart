enum HistoryStatusFilter {
  all,
  pending,
  approved,
  rejected,
  cancelled,
  reschedule,
  completed,
}

enum HistoryPaymentFilter { all, cash, online }

enum HistoryTimeFilter { all, upcoming, past }

class HistoryFilters {
  HistoryFilters._();

  static DateTime? parseAppointmentDateTime(Map<String, dynamic> data) {
    final dateRaw = data['date']?.toString().trim();
    if (dateRaw == null || dateRaw.isEmpty) return null;

    final dateParts = dateRaw.split('/');
    if (dateParts.length != 3) return null;

    final month = int.tryParse(dateParts[0]);
    final day = int.tryParse(dateParts[1]);
    final year = int.tryParse(dateParts[2]);
    if (month == null || day == null || year == null) return null;

    var hour = 0;
    var minute = 0;
    final timeRaw = data['timeSlot']?.toString().trim();
    if (timeRaw != null && timeRaw.isNotEmpty) {
      final match = RegExp(
        r'^(\d{1,2}):(\d{2})\s*(AM|PM)$',
        caseSensitive: false,
      ).firstMatch(timeRaw);
      if (match != null) {
        hour = int.parse(match.group(1)!);
        minute = int.parse(match.group(2)!);
        final period = match.group(3)!.toUpperCase();
        if (period == 'PM' && hour != 12) hour += 12;
        if (period == 'AM' && hour == 12) hour = 0;
      }
    }

    return DateTime(year, month, day, hour, minute);
  }

  /// Aligns with admin workflow statuses (legacy `confirmed` → approved/pending).
  static String normalizeStatus(Map<String, dynamic> data) {
    final raw = data['status']?.toString().trim().toLowerCase() ?? '';
    const allowed = {
      'pending',
      'approved',
      'rejected',
      'cancelled',
      'reschedule',
      'completed',
    };
    if (allowed.contains(raw)) return raw;
    return data['confirmed'] == true ? 'approved' : 'pending';
  }

  static bool matchesSearch(Map<String, dynamic> data, String query) {
    final normalized = query.trim().toLowerCase();
    if (normalized.isEmpty) return true;

    final haystack = [
      data['service'],
      data['doctor'],
      data['date'],
      data['timeSlot'],
      data['paymentMethod'],
      data['bookingNumber'],
      data['status'],
    ]
        .map((value) => value?.toString().toLowerCase() ?? '')
        .join(' ');

    return haystack.contains(normalized);
  }

  static bool matchesStatus(
    Map<String, dynamic> data,
    HistoryStatusFilter filter,
  ) {
    if (filter == HistoryStatusFilter.all) return true;
    final status = normalizeStatus(data);
    switch (filter) {
      case HistoryStatusFilter.pending:
        return status == 'pending';
      case HistoryStatusFilter.approved:
        return status == 'approved';
      case HistoryStatusFilter.rejected:
        return status == 'rejected';
      case HistoryStatusFilter.cancelled:
        return status == 'cancelled';
      case HistoryStatusFilter.reschedule:
        return status == 'reschedule';
      case HistoryStatusFilter.completed:
        return status == 'completed';
      case HistoryStatusFilter.all:
        return true;
    }
  }

  static bool matchesPayment(
    Map<String, dynamic> data,
    HistoryPaymentFilter filter,
  ) {
    if (filter == HistoryPaymentFilter.all) return true;

    final method = data['paymentMethod']?.toString().trim().toLowerCase() ?? '';
    if (filter == HistoryPaymentFilter.cash) {
      return method == 'cash';
    }

    return method == 'gcash' ||
        method == 'paymaya' ||
        method == 'qrph' ||
        method == 'qr' ||
        method == 'online' ||
        (method.isNotEmpty && method != 'cash');
  }

  static bool matchesTime(
    Map<String, dynamic> data,
    HistoryTimeFilter filter,
  ) {
    if (filter == HistoryTimeFilter.all) return true;

    final appointmentAt = parseAppointmentDateTime(data);
    if (appointmentAt == null) {
      return filter == HistoryTimeFilter.past;
    }

    final now = DateTime.now();
    return filter == HistoryTimeFilter.upcoming
        ? appointmentAt.isAfter(now)
        : !appointmentAt.isAfter(now);
  }

  static bool hasActiveFilters({
    required String searchQuery,
    required HistoryStatusFilter status,
    required HistoryPaymentFilter payment,
    required HistoryTimeFilter time,
  }) {
    return searchQuery.trim().isNotEmpty ||
        status != HistoryStatusFilter.all ||
        payment != HistoryPaymentFilter.all ||
        time != HistoryTimeFilter.all;
  }

  static bool matchesAll(
    Map<String, dynamic> data, {
    required String searchQuery,
    required HistoryStatusFilter status,
    required HistoryPaymentFilter payment,
    required HistoryTimeFilter time,
  }) {
    return matchesSearch(data, searchQuery) &&
        matchesStatus(data, status) &&
        matchesPayment(data, payment) &&
        matchesTime(data, time);
  }
}
