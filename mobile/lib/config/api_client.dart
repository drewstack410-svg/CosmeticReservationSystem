import 'dart:convert';

import 'package:firebase_auth/firebase_auth.dart';
import 'package:http/http.dart' as http;

import 'api_config.dart';

class ApiException implements Exception {
  ApiException(this.message, {this.statusCode});

  final String message;
  final int? statusCode;

  @override
  String toString() => message;
}

Future<Map<String, String>> _authHeaders({required bool skipAuth}) async {
  final headers = <String, String>{
    'Content-Type': 'application/json',
  };

  if (!skipAuth) {
    final user = FirebaseAuth.instance.currentUser;
    if (user == null) {
      throw ApiException('Not signed in.');
    }
    final token = await user.getIdToken();
    headers['Authorization'] = 'Bearer $token';
  }

  return headers;
}

Future<Map<String, dynamic>> apiRequest(
  String url, {
  String method = 'GET',
  Map<String, dynamic>? body,
  bool skipAuth = false,
}) async {
  final headers = await _authHeaders(skipAuth: skipAuth);
  final uri = Uri.parse(url);

  late http.Response res;

  switch (method.toUpperCase()) {
    case 'POST':
      res = await http.post(uri, headers: headers, body: jsonEncode(body ?? {}));
      break;
    case 'PUT':
      res = await http.put(uri, headers: headers, body: jsonEncode(body ?? {}));
      break;
    case 'PATCH':
      res = await http.patch(uri, headers: headers, body: jsonEncode(body ?? {}));
      break;
    case 'DELETE':
      res = await http.delete(uri, headers: headers);
      break;
    default:
      res = await http.get(uri, headers: headers);
  }

  Map<String, dynamic> json = {};
  try {
    json = jsonDecode(res.body) as Map<String, dynamic>;
  } catch (_) {
    json = {};
  }

  if (res.statusCode == 401 && !skipAuth) {
    throw ApiException(
      json['error']?.toString() ?? 'Session expired. Please sign in again.',
      statusCode: 401,
    );
  }

  if (res.statusCode < 200 ||
      res.statusCode >= 300 ||
      json['success'] == false) {
    throw ApiException(
      json['error']?.toString() ?? 'Request failed (${res.statusCode})',
      statusCode: res.statusCode,
    );
  }

  return json;
}

Future<bool> checkServerConnection() async {
  try {
    final res = await http
        .get(Uri.parse(ApiConfig.healthUrl))
        .timeout(const Duration(seconds: 3));
    return res.statusCode >= 200 && res.statusCode < 300;
  } catch (_) {
    return false;
  }
}
