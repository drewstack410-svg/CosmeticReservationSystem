/// Doctor booking availability helpers (mirrors web/server Model A slots).

const List<String> kBookingTimeSlots = [
  '9:00 AM',
  '10:00 AM',
  '11:00 AM',
  '1:00 PM',
  '2:00 PM',
  '3:00 PM',
];

Map<String, dynamic> normalizeDoctorAvailability(dynamic raw) {
  final weekdays = <int, bool>{
    0: false,
    1: true,
    2: true,
    3: true,
    4: true,
    5: true,
    6: true,
  };

  final blockedDates = <String>[];
  final blockedSlotsByDate = <String, List<String>>{};

  if (raw is! Map) {
    return {
      'weekdays': weekdays,
      'blockedDates': blockedDates,
      'blockedSlotsByDate': blockedSlotsByDate,
    };
  }

  final sourceWeekdays = raw['weekdays'];
  if (sourceWeekdays is Map) {
    for (var day = 0; day <= 6; day++) {
      final value = sourceWeekdays[day] ?? sourceWeekdays['$day'];
      if (value != null) {
        weekdays[day] = value == true;
      }
    }
  }

  final sourceBlocked = raw['blockedDates'];
  if (sourceBlocked is List) {
    for (final item in sourceBlocked) {
      final key = formatPosDateKeyFromRaw(item);
      if (key.isNotEmpty && !blockedDates.contains(key)) {
        blockedDates.add(key);
      }
    }
  }

  final sourceSlots = raw['blockedSlotsByDate'];
  if (sourceSlots is Map) {
    sourceSlots.forEach((key, value) {
      final dateKey = formatPosDateKeyFromRaw(key);
      if (dateKey.isEmpty || value is! List) return;
      final slots = value
          .map((slot) => slot?.toString().trim() ?? '')
          .where((slot) => slot.isNotEmpty && kBookingTimeSlots.contains(slot))
          .toSet()
          .toList();
      if (slots.isNotEmpty) {
        blockedSlotsByDate[dateKey] = slots;
      }
    });
  }

  return {
    'weekdays': weekdays,
    'blockedDates': blockedDates,
    'blockedSlotsByDate': blockedSlotsByDate,
  };
}

String formatPosDateKey(DateTime date) =>
    '${date.month}/${date.day}/${date.year}';

String formatPosDateKeyFromRaw(dynamic value) {
  if (value is DateTime) return formatPosDateKey(value);
  final raw = value?.toString().trim() ?? '';
  if (raw.isEmpty) return '';
  final match = RegExp(r'^(\d{1,2})/(\d{1,2})/(\d{4})$').firstMatch(raw);
  if (match != null) {
    return '${int.parse(match.group(1)!)}/${int.parse(match.group(2)!)}/${match.group(3)!}';
  }
  final parsed = DateTime.tryParse(raw);
  if (parsed != null) return formatPosDateKey(parsed);
  return raw;
}

bool isDoctorDateBookable(Map<String, dynamic>? availability, DateTime date) {
  final avail = normalizeDoctorAvailability(availability);
  final weekdays = avail['weekdays'] as Map<int, bool>;
  // Dart DateTime.weekday: Mon=1..Sun=7. Our map uses Sun=0..Sat=6.
  final dayIndex = date.weekday % 7;
  if (weekdays[dayIndex] != true) return false;
  final key = formatPosDateKey(date);
  final blocked = avail['blockedDates'] as List<String>;
  if (blocked.contains(key)) return false;
  return true;
}

List<String> availableSlotsForDoctorDate(
  Map<String, dynamic>? availability,
  DateTime date, {
  List<String> allSlots = kBookingTimeSlots,
}) {
  if (!isDoctorDateBookable(availability, date)) return [];
  final avail = normalizeDoctorAvailability(availability);
  final key = formatPosDateKey(date);
  final blockedMap = avail['blockedSlotsByDate'] as Map<String, List<String>>;
  final blocked = blockedMap[key] ?? const <String>[];
  return allSlots.where((slot) => !blocked.contains(slot)).toList();
}
