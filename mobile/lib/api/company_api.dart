import '../config/api_client.dart';
import '../config/api_config.dart';

/// GET /api/company — load saved company profile (public, no auth required).
Future<Map<String, dynamic>?> fetchCompany() async {
  final json = await apiRequest(
    ApiConfig.companyUrl,
    skipAuth: true,
  );
  final data = json['data'];
  if (data is Map<String, dynamic>) {
    return data;
  }
  return null;
}
