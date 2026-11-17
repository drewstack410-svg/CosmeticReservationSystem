import '../config/api_client.dart';
import '../config/api_config.dart';

Future<List<Map<String, dynamic>>> fetchServices() async {
  final json = await apiRequest(
    ApiConfig.servicesUrl,
    skipAuth: true,
  );
  final data = json['data'];
  if (data is! List) return [];

  return data
      .whereType<Map>()
      .map((item) => Map<String, dynamic>.from(item))
      .toList();
}
