import 'dart:io' show Platform;

import 'package:flutter/foundation.dart';

/// API configuration — mirrors `client/src/config/api.js`.
///
/// Set [useVercel] to `false` for local development, or pass at run time:
/// `flutter run --dart-define=USE_VERCEL=false`
///
/// Optional overrides:
/// - `--dart-define=LOCAL_API_HOST=192.168.1.10` (physical device on same network)
/// - `--dart-define=API_PORT=5000`
class ApiConfig {
  /// `true` → Vercel production API. `false` → local server ([_localBaseUrl]).
  static const bool useVercel = bool.fromEnvironment(
    'USE_VERCEL',
    defaultValue: true,
  );

  static const String _vercelBaseUrl =
      'https://pose-aesthetic-clinic-server.vercel.app';

  static const int _localPort = int.fromEnvironment(
    'API_PORT',
    defaultValue: 5000,
  );

  static const String _localApiHostOverride = String.fromEnvironment(
    'LOCAL_API_HOST',
    defaultValue: '',
  );

  static String get _localBaseUrl {
    final host = _resolveLocalHost();
    return 'http://$host:$_localPort';
  }

  /// Android emulator reaches the host machine via `10.0.2.2`; iOS simulator and
  /// desktop use `localhost`. Override with [LOCAL_API_HOST] for real devices.
  static String _resolveLocalHost() {
    if (_localApiHostOverride.isNotEmpty) {
      return _localApiHostOverride;
    }

    if (kIsWeb) {
      return 'localhost';
    }

    if (Platform.isAndroid) {
      return '10.0.2.2';
    }

    return 'localhost';
  }

  static String get apiBaseUrl => useVercel ? _vercelBaseUrl : _localBaseUrl;

  static const String usersPath = '/api/users';
  static const String authSessionPath = '/api/auth/session';
  static const String forgotPasswordSendOtpPath =
      '/api/auth/forgot-password/send-otp';
  static const String forgotPasswordResetPath = '/api/auth/forgot-password/reset';
  static const String signupSendOtpPath = '/api/auth/signup/send-otp';
  static const String signupVerifyOtpPath = '/api/auth/signup/verify-otp';
  static const String signupCompleteVerificationPath =
      '/api/auth/signup/complete-verification';
  static const String themePath = '/api/theme';
  static const String companyPath = '/api/company';
  static const String servicesPath = '/api/services';
  static const String appointmentsPath = '/api/appointments';
  static const String paymentsPath = '/api/payments';
  static const String notificationsPath = '/api/notifications';
  static const String chatsPath = '/api/chats';
  static const String healthPath = '/health';

  static String get usersUrl => '$apiBaseUrl$usersPath';
  static String get authSessionUrl => '$apiBaseUrl$authSessionPath';
  static String get forgotPasswordSendOtpUrl =>
      '$apiBaseUrl$forgotPasswordSendOtpPath';
  static String get forgotPasswordResetUrl =>
      '$apiBaseUrl$forgotPasswordResetPath';
  static String get signupSendOtpUrl => '$apiBaseUrl$signupSendOtpPath';
  static String get signupVerifyOtpUrl => '$apiBaseUrl$signupVerifyOtpPath';
  static String get signupCompleteVerificationUrl =>
      '$apiBaseUrl$signupCompleteVerificationPath';
  static String get themeUrl => '$apiBaseUrl$themePath';
  static String get companyUrl => '$apiBaseUrl$companyPath';
  static String get servicesUrl => '$apiBaseUrl$servicesPath';
  static String get appointmentsUrl => '$apiBaseUrl$appointmentsPath';
  static String appointmentUrl(String id) =>
      '$appointmentsUrl/${Uri.encodeComponent(id)}';
  static String get appointmentBookedSlotsUrl =>
      '$appointmentsUrl/booked-slots';
  static String get doctorsUrl => '$apiBaseUrl$usersPath/doctors';
  static String get paymentsUrl => '$apiBaseUrl$paymentsPath';
  static String get appointmentPaymentIntentUrl =>
      '$paymentsUrl/appointment/intent';
  static String get vipMembershipIntentUrl => '$paymentsUrl/vip/intent';
  static String get vipMembershipFinalizeUrl => '$paymentsUrl/vip/finalize';
  static String get appointmentPaymentCashUrl => '$paymentsUrl/appointment/cash';
  static String get appointmentPaymentPayUrl => '$paymentsUrl/appointment/pay';
  static String get appointmentPaymentFinalizeUrl =>
      '$paymentsUrl/appointment/finalize';
  static String appointmentPaymentQrStatusUrl(String paymentIntentId) =>
      '$paymentsUrl/appointment/qr/${Uri.encodeComponent(paymentIntentId)}';
  static String get notificationsUrl => '$apiBaseUrl$notificationsPath';
  static String get chatsUrl => '$apiBaseUrl$chatsPath';
  static String get healthUrl => '$apiBaseUrl$healthPath';

  static String userUrl(String id) => '$usersUrl/$id';
  static String get fcmTokenUrl => '$usersUrl/me/fcm-token';
  static String get fcmTokenRemoveUrl => '$usersUrl/me/fcm-token/remove';
}
