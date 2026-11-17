const signupGenders = {
  'male': 'Male',
  'female': 'Female',
  'other': 'Other',
  'prefer_not_to_say': 'Prefer not to say',
};

String getGenderLabel(String? value) {
  if (value == null || value.trim().isEmpty) return '';
  return signupGenders[value] ?? value;
}

String formatDisplayDate(dynamic value) {
  if (value == null) return '';

  DateTime? date;

  if (value is DateTime) {
    date = value;
  } else if (value is String || value is num) {
    date = DateTime.tryParse(value.toString());
  } else if (value is Map) {
    final seconds = value['_seconds'];
    if (seconds is num) {
      date = DateTime.fromMillisecondsSinceEpoch((seconds * 1000).round());
    }
  }

  if (date == null) return '';

  const months = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'May',
    'Jun',
    'Jul',
    'Aug',
    'Sep',
    'Oct',
    'Nov',
    'Dec',
  ];

  return '${months[date.month - 1]} ${date.day}, ${date.year}';
}

String formatAddressLocation(Map<String, dynamic> address) {
  final parts = [
    address['streetName'],
    address['building'],
    address['houseNo'],
  ]
      .whereType<String>()
      .map((part) => part.trim())
      .where((part) => part.isNotEmpty)
      .toList();

  if (parts.isNotEmpty) {
    return parts.join(', ');
  }

  final line1 = address['line1']?.toString().trim();
  if (line1 != null && line1.isNotEmpty) return line1;

  return address['formattedAddress']?.toString().trim() ?? '';
}

List<Map<String, dynamic>> parseAddresses(dynamic value) {
  if (value is! List) return [];
  return value.whereType<Map>().map((item) => Map<String, dynamic>.from(item)).toList();
}

/// Prefer structured `addresses[]`; fall back to legacy `address` / `phoneNumber`.
List<Map<String, dynamic>> resolveCustomerAddresses(Map<String, dynamic> customer) {
  final list = parseAddresses(customer['addresses']);
  if (list.isNotEmpty) return list;

  final legacyAddress = customer['address']?.toString().trim() ?? '';
  final legacyPhone = (customer['phoneNumber'] ?? customer['phone'])?.toString().trim() ?? '';
  if (legacyAddress.isEmpty && legacyPhone.isEmpty) return const [];

  final nameParts = [
    customer['firstName'],
    customer['middleName'],
    customer['lastName'],
  ]
      .map((part) => part?.toString().trim())
      .whereType<String>()
      .where((part) => part.isNotEmpty)
      .toList();
  final contact = nameParts.isNotEmpty
      ? nameParts.join(' ')
      : (customer['displayName'] ?? customer['name'])?.toString().trim() ?? 'Address';

  return [
    {
      'id': 'legacy',
      'contactFullName': contact.isEmpty ? 'Address' : contact,
      'phone': legacyPhone,
      'streetName': legacyAddress,
      'formattedAddress': legacyAddress,
      'isDefault': true,
    },
  ];
}
