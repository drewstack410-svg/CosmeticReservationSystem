import '../config/api_client.dart';
import '../config/api_config.dart';

Future<List<Map<String, dynamic>>> fetchNotifications() async {
  final json = await apiRequest(ApiConfig.notificationsUrl);
  final data = json['data'];
  if (data is List) {
    return data
        .whereType<Map>()
        .map((item) => Map<String, dynamic>.from(item))
        .toList();
  }
  return [];
}

Future<Map<String, dynamic>> markNotificationRead(String id) async {
  final json = await apiRequest(
    '${ApiConfig.notificationsUrl}/$id/read',
    method: 'PATCH',
  );
  final data = json['data'];
  return data is Map ? Map<String, dynamic>.from(data) : {};
}

Future<void> markAllNotificationsRead() async {
  await apiRequest(
    '${ApiConfig.notificationsUrl}/read-all',
    method: 'PATCH',
  );
}
