import '../config/api_client.dart';
import '../config/api_config.dart';

Future<void> registerFcmToken(String token) async {
  await apiRequest(
    ApiConfig.fcmTokenUrl,
    method: 'POST',
    body: {'token': token},
  );
}

Future<void> unregisterFcmToken(String token) async {
  await apiRequest(
    ApiConfig.fcmTokenRemoveUrl,
    method: 'POST',
    body: {'token': token},
  );
}
