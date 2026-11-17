import '../config/api_client.dart';
import '../config/api_config.dart';

Future<Map<String, dynamic>> fetchMyChatThread() async {
  final json = await apiRequest('${ApiConfig.chatsUrl}/me');
  final data = json['data'];
  return data is Map ? Map<String, dynamic>.from(data) : {};
}

Future<List<Map<String, dynamic>>> fetchChatMessages(String threadId) async {
  final json = await apiRequest('${ApiConfig.chatsUrl}/$threadId/messages');
  final data = json['data'];
  if (data is List) {
    return data
        .whereType<Map>()
        .map((item) => Map<String, dynamic>.from(item))
        .toList();
  }
  return [];
}

Future<Map<String, dynamic>> sendChatMessage(String threadId, String text) async {
  final json = await apiRequest(
    '${ApiConfig.chatsUrl}/$threadId/messages',
    method: 'POST',
    body: {'text': text},
  );
  final data = json['data'];
  return data is Map ? Map<String, dynamic>.from(data) : {};
}

Future<void> markChatThreadRead(String threadId) async {
  await apiRequest(
    '${ApiConfig.chatsUrl}/$threadId/read',
    method: 'PATCH',
  );
}
