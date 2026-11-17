import '../config/api_client.dart';
import '../config/api_config.dart';

class AppointmentPaymentIntent {
  const AppointmentPaymentIntent({
    required this.paymentIntentId,
    required this.clientKey,
    required this.status,
    required this.amountCentavos,
    this.holdSeconds = 600,
    this.holdExpiresAt,
  });

  final String paymentIntentId;
  final String clientKey;
  final String status;
  final int amountCentavos;
  /// Soft slot hold while paying (first-come booking window).
  final int holdSeconds;
  final DateTime? holdExpiresAt;

  factory AppointmentPaymentIntent.fromJson(Map<String, dynamic> json) {
    DateTime? expiresAt;
    final raw = json['holdExpiresAt']?.toString().trim();
    if (raw != null && raw.isNotEmpty) {
      expiresAt = DateTime.tryParse(raw)?.toLocal();
    }
    return AppointmentPaymentIntent(
      paymentIntentId: json['paymentIntentId']?.toString() ?? '',
      clientKey: json['clientKey']?.toString() ?? '',
      status: json['status']?.toString() ?? '',
      amountCentavos: int.tryParse(json['amountCentavos']?.toString() ?? '') ?? 0,
      holdSeconds: int.tryParse(json['holdSeconds']?.toString() ?? '') ?? 600,
      holdExpiresAt: expiresAt,
    );
  }
}

class AppointmentPaymentResult {
  const AppointmentPaymentResult({
    required this.paymentIntentId,
    required this.status,
    this.redirectUrl,
    this.qrImageUrl,
    this.paymentMethodType,
  });

  final String paymentIntentId;
  final String status;
  final String? redirectUrl;
  final String? qrImageUrl;
  final String? paymentMethodType;

  factory AppointmentPaymentResult.fromJson(Map<String, dynamic> json) {
    return AppointmentPaymentResult(
      paymentIntentId: json['paymentIntentId']?.toString() ?? '',
      status: json['status']?.toString() ?? '',
      redirectUrl: json['redirectUrl']?.toString(),
      qrImageUrl: json['qrImageUrl']?.toString(),
      paymentMethodType: json['paymentMethodType']?.toString(),
    );
  }
}

class QrPaymentStatus {
  const QrPaymentStatus({
    required this.paymentIntentId,
    required this.status,
    this.amount = 0,
    this.qrImageUrl,
    this.paid = false,
  });

  final String paymentIntentId;
  final String status;
  final double amount;
  final String? qrImageUrl;
  final bool paid;

  factory QrPaymentStatus.fromJson(Map<String, dynamic> json) {
    return QrPaymentStatus(
      paymentIntentId: json['paymentIntentId']?.toString() ?? '',
      status: json['status']?.toString() ?? '',
      amount: double.tryParse(json['amount']?.toString() ?? '') ?? 0,
      qrImageUrl: json['qrImageUrl']?.toString(),
      paid: json['paid'] == true || json['status']?.toString() == 'succeeded',
    );
  }
}

class AppointmentFinalizeResult {
  const AppointmentFinalizeResult({
    required this.paymentIntentId,
    required this.status,
    this.appointmentId,
    this.fulfilled = false,
    this.alreadyFulfilled = false,
    this.alreadyVip = false,
    this.isVip = false,
  });

  final String paymentIntentId;
  final String status;
  final String? appointmentId;
  final bool fulfilled;
  final bool alreadyFulfilled;
  final bool alreadyVip;
  final bool isVip;

  factory AppointmentFinalizeResult.fromJson(Map<String, dynamic> json) {
    return AppointmentFinalizeResult(
      paymentIntentId: json['paymentIntentId']?.toString() ?? '',
      status: json['status']?.toString() ?? '',
      appointmentId: json['appointmentId']?.toString(),
      fulfilled: json['fulfilled'] == true,
      alreadyFulfilled: json['alreadyFulfilled'] == true,
      alreadyVip: json['alreadyVip'] == true,
      isVip: json['isVip'] == true,
    );
  }
}

Future<AppointmentPaymentIntent> createVipMembershipIntent({
  String? name,
  String? email,
}) async {
  final json = await apiRequest(
    ApiConfig.vipMembershipIntentUrl,
    method: 'POST',
    body: {
      if (name != null && name.trim().isNotEmpty) 'name': name.trim(),
      if (email != null && email.trim().isNotEmpty) 'email': email.trim(),
    },
  );

  final data = json['data'];
  if (data is! Map) {
    throw ApiException('Invalid VIP payment intent response.');
  }

  return AppointmentPaymentIntent.fromJson(Map<String, dynamic>.from(data));
}

Future<AppointmentFinalizeResult> finalizeVipMembershipPayment({
  required String paymentIntentId,
}) async {
  final json = await apiRequest(
    ApiConfig.vipMembershipFinalizeUrl,
    method: 'POST',
    body: {'paymentIntentId': paymentIntentId},
  );

  final data = json['data'];
  if (data is! Map) {
    throw ApiException('Invalid VIP finalize response.');
  }

  return AppointmentFinalizeResult.fromJson(Map<String, dynamic>.from(data));
}

Future<AppointmentPaymentIntent> createAppointmentPaymentIntent({
  required String doctor,
  required String date,
  required String timeSlot,
  required String service,
  required String email,
  required String name,
  required double totalAmount,
  double reservationFee = 0,
  bool waiverAccepted = false,
  bool policyAccepted = false,
  Map<String, dynamic>? healthQuestionnaire,
}) async {
  final json = await apiRequest(
    ApiConfig.appointmentPaymentIntentUrl,
    method: 'POST',
    body: {
      'doctor': doctor,
      'date': date,
      'timeSlot': timeSlot,
      'service': service,
      'email': email,
      'name': name,
      'totalAmount': totalAmount,
      'waiverAccepted': waiverAccepted,
      'policyAccepted': policyAccepted,
      if (reservationFee > 0) 'reservationFee': reservationFee,
      if (healthQuestionnaire != null) 'healthQuestionnaire': healthQuestionnaire,
    },
  );

  final data = json['data'];
  if (data is! Map) {
    throw ApiException('Invalid payment intent response.');
  }

  return AppointmentPaymentIntent.fromJson(Map<String, dynamic>.from(data));
}

Future<AppointmentPaymentResult> payAppointment({
  required String paymentIntentId,
  required String paymentMethodType,
  required String name,
  required String email,
  required String phone,
  required String doctor,
  required String date,
  required String timeSlot,
  required String service,
}) async {
  final json = await apiRequest(
    ApiConfig.appointmentPaymentPayUrl,
    method: 'POST',
    body: {
      'paymentIntentId': paymentIntentId,
      'paymentMethodType': paymentMethodType,
      'billing': {
        'name': name,
        'email': email,
        'phone': phone,
      },
      'doctor': doctor,
      'date': date,
      'timeSlot': timeSlot,
      'service': service,
      'email': email,
      'name': name,
    },
  );

  final data = json['data'];
  if (data is! Map) {
    throw ApiException('Invalid payment response.');
  }

  return AppointmentPaymentResult.fromJson(Map<String, dynamic>.from(data));
}

Future<AppointmentFinalizeResult> finalizeAppointmentPayment({
  required String paymentIntentId,
  String? paymentMethodType,
}) async {
  final json = await apiRequest(
    ApiConfig.appointmentPaymentFinalizeUrl,
    method: 'POST',
    body: {
      'paymentIntentId': paymentIntentId,
      if (paymentMethodType != null) 'paymentMethodType': paymentMethodType,
    },
  );

  final data = json['data'];
  if (data is! Map) {
    throw ApiException('Invalid finalize response.');
  }

  return AppointmentFinalizeResult.fromJson(Map<String, dynamic>.from(data));
}

Future<QrPaymentStatus> getAppointmentQrStatus(String paymentIntentId) async {
  final json = await apiRequest(
    ApiConfig.appointmentPaymentQrStatusUrl(paymentIntentId),
    method: 'GET',
  );

  final data = json['data'];
  if (data is! Map) {
    throw ApiException('Invalid QR status response.');
  }

  return QrPaymentStatus.fromJson(Map<String, dynamic>.from(data));
}

class CashAppointmentResult {
  const CashAppointmentResult({
    required this.appointmentId,
    this.paymentMethod = 'cash',
    this.paymentStatus = 'pending',
    this.fulfilled = false,
  });

  final String appointmentId;
  final String paymentMethod;
  final String paymentStatus;
  final bool fulfilled;

  factory CashAppointmentResult.fromJson(Map<String, dynamic> json) {
    return CashAppointmentResult(
      appointmentId: json['appointmentId']?.toString() ?? '',
      paymentMethod: json['paymentMethod']?.toString() ?? 'cash',
      paymentStatus: json['paymentStatus']?.toString() ?? 'pending',
      fulfilled: json['fulfilled'] == true,
    );
  }
}

Future<CashAppointmentResult> bookCashAppointment({
  required String doctor,
  required String date,
  required String timeSlot,
  required String service,
  required String email,
  required String name,
  required double totalAmount,
  String? phone,
  double reservationFee = 0,
}) async {
  final json = await apiRequest(
    ApiConfig.appointmentPaymentCashUrl,
    method: 'POST',
    body: {
      'doctor': doctor,
      'date': date,
      'timeSlot': timeSlot,
      'service': service,
      'email': email,
      'name': name,
      'totalAmount': totalAmount,
      if (phone != null && phone.trim().isNotEmpty) 'phone': phone.trim(),
      if (reservationFee > 0) 'reservationFee': reservationFee,
    },
  );

  final data = json['data'];
  if (data is! Map) {
    throw ApiException('Invalid cash booking response.');
  }

  return CashAppointmentResult.fromJson(Map<String, dynamic>.from(data));
}
