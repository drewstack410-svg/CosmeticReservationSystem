import '../config/api_client.dart';
import '../config/api_config.dart';

const String customerRoleKey = 'customer';

Future<List<dynamic>> fetchUsers() async {
  final json = await apiRequest(ApiConfig.usersUrl);
  return (json['data'] as List<dynamic>?) ?? [];
}

Future<Map<String, dynamic>?> fetchUser(String id) async {
  final json = await apiRequest(ApiConfig.userUrl(id));
  final data = json['data'];
  if (data is Map<String, dynamic>) {
    return data;
  }
  return null;
}

Future<Map<String, dynamic>> updateUser(
  String id,
  Map<String, dynamic> payload,
) async {
  final json = await apiRequest(
    ApiConfig.userUrl(id),
    method: 'PUT',
    body: payload,
  );
  return (json['data'] as Map<String, dynamic>?) ?? {};
}

bool isVipUser(Map<String, dynamic>? user) {
  return user != null && user['isVip'] == true;
}

String formatUserName(Map<String, dynamic>? user) {
  if (user == null) return '';

  final parts = [
    user['firstName'],
    user['middleName'],
    user['lastName'],
  ]
      .whereType<String>()
      .map((part) => part.trim())
      .where((part) => part.isNotEmpty)
      .toList();

  final fullName = parts.join(' ').trim();
  if (fullName.isNotEmpty) return fullName;

  final displayName = user['displayName']?.toString().trim();
  if (displayName != null && displayName.isNotEmpty) return displayName;

  final email = user['email']?.toString().trim();
  if (email != null && email.isNotEmpty) return email;

  return '—';
}
