class UserProfile {
  static String displayName(Map<String, dynamic> data) {
    final legacyName = data['name']?.toString().trim();
    if (legacyName != null && legacyName.isNotEmpty) {
      return legacyName;
    }

    final parts = [data['firstName'], data['middleName'], data['lastName']]
        .map((part) => part?.toString().trim())
        .whereType<String>()
        .where((part) => part.isNotEmpty)
        .toList();

    if (parts.isNotEmpty) {
      return parts.join(' ');
    }

    final display = data['displayName']?.toString().trim();
    if (display != null && display.isNotEmpty) {
      return display;
    }

    return 'N/A';
  }

  static String readField(
    Map<String, dynamic> data,
    List<String> keys, {
    String fallback = 'N/A',
  }) {
    for (final key in keys) {
      final value = data[key]?.toString().trim();
      if (value != null && value.isNotEmpty) {
        return value;
      }
    }
    return fallback;
  }

  static String address(Map<String, dynamic> data) {
    final direct = data['address']?.toString().trim();
    if (direct != null && direct.isNotEmpty) {
      return direct;
    }

    final addresses = data['addresses'];
    if (addresses is List && addresses.isNotEmpty) {
      final first = addresses.first;
      if (first is Map) {
        final formatted = first['formattedAddress']?.toString().trim();
        if (formatted != null && formatted.isNotEmpty) {
          return formatted;
        }
      }
    }

    return '';
  }
}
