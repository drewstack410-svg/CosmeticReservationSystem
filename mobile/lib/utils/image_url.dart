import 'package:flutter/material.dart';

/// Returns true only for usable remote http/https image URLs.
bool isHttpImageUrl(String? value) {
  if (value == null) return false;

  final trimmed = value.trim();
  if (trimmed.isEmpty) return false;

  final uri = Uri.tryParse(trimmed);
  if (uri == null || !uri.hasScheme || uri.host.isEmpty) {
    return false;
  }

  return uri.scheme == 'http' || uri.scheme == 'https';
}

String? normalizeNetworkImageUrl(String? value) {
  if (!isHttpImageUrl(value)) return null;
  return value!.trim();
}

ImageProvider? networkImageProvider(String? value) {
  final url = normalizeNetworkImageUrl(value);
  if (url == null) return null;
  return NetworkImage(url);
}
