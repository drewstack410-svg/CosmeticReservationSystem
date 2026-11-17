import '../config/api_client.dart';
import '../config/api_config.dart';

Future<List<Map<String, dynamic>>> fetchAppointments() async {
  final json = await apiRequest(ApiConfig.appointmentsUrl);
  final data = json['data'];
  if (data is! List) return [];

  return data
      .whereType<Map>()
      .map((item) => Map<String, dynamic>.from(item))
      .toList();
}

Future<Map<String, dynamic>?> fetchAppointment(String id) async {
  final json = await apiRequest(ApiConfig.appointmentUrl(id));
  final data = json['data'];
  if (data is Map<String, dynamic>) return data;
  if (data is Map) return Map<String, dynamic>.from(data);
  return null;
}

Future<Map<String, dynamic>> submitAppointmentReview(
  String id, {
  required int rating,
  String comment = '',
}) async {
  final json = await apiRequest(
    '${ApiConfig.appointmentUrl(id)}/review',
    method: 'POST',
    body: {
      'rating': rating,
      'comment': comment,
    },
  );
  final data = json['data'];
  if (data is Map<String, dynamic>) return data;
  if (data is Map) return Map<String, dynamic>.from(data);
  return {};
}

Future<List<String>> fetchBookedSlots({
  required String doctor,
  required String date,
}) async {
  final params = {
    'doctor': doctor.trim(),
    'date': date.trim(),
  };
  final uri = Uri.parse(ApiConfig.appointmentBookedSlotsUrl)
      .replace(queryParameters: params);
  final json = await apiRequest(uri.toString());
  final data = json['data'];
  if (data is! Map) return [];
  final slots = data['timeSlots'];
  if (slots is! List) return [];
  return slots.map((s) => s.toString().trim()).where((s) => s.isNotEmpty).toList();
}
