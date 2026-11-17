import '../config/api_client.dart';
import '../config/api_config.dart';

/// GET /api/theme — load saved palette (public, no auth required).
Future<Map<String, dynamic>?> fetchTheme() async {
  final json = await apiRequest(
    ApiConfig.themeUrl,
    skipAuth: true,
  );
  final data = json['data'];
  if (data is Map<String, dynamic>) {
    return data;
  }
  return null;
}
