import '../config/api_client.dart';
import '../config/api_config.dart';

bool isOtpCooldownError(Object error) {
  return RegExp(
    r'please wait \d+ seconds',
    caseSensitive: false,
  ).hasMatch(error.toString());
}

Future<Map<String, dynamic>?> fetchSession() async {
  final json = await apiRequest(ApiConfig.authSessionUrl);
  final data = json['data'];
  if (data is Map<String, dynamic>) {
    return data;
  }
  return null;
}

Future<String> sendForgotPasswordOtp(String email) async {
  final json = await apiRequest(
    ApiConfig.forgotPasswordSendOtpUrl,
    method: 'POST',
    body: {'email': email},
    skipAuth: true,
  );
  return json['message']?.toString() ??
      'Verification code sent. Check your email.';
}

Future<String> resetPasswordWithOtp({
  required String email,
  required String otp,
  required String password,
}) async {
  final json = await apiRequest(
    ApiConfig.forgotPasswordResetUrl,
    method: 'POST',
    body: {
      'email': email,
      'otp': otp,
      'password': password,
    },
    skipAuth: true,
  );
  return json['message']?.toString() ??
      'Password updated successfully. You can sign in now.';
}

Future<String> sendSignupVerificationOtp(String email) async {
  final json = await apiRequest(
    ApiConfig.signupSendOtpUrl,
    method: 'POST',
    body: {'email': email},
    skipAuth: true,
  );
  return json['message']?.toString() ??
      'Verification code sent. Check your email.';
}

Future<String> verifySignupOtp({
  required String email,
  required String otp,
}) async {
  final json = await apiRequest(
    ApiConfig.signupVerifyOtpUrl,
    method: 'POST',
    body: {
      'email': email,
      'otp': otp,
    },
    skipAuth: true,
  );
  return json['message']?.toString() ??
      'Email verified. You can continue creating your account.';
}

Future<void> completeSignupVerification() async {
  await apiRequest(
    ApiConfig.signupCompleteVerificationUrl,
    method: 'POST',
    body: {},
  );
}
