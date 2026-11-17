import '../config/api_client.dart';
import '../config/api_config.dart';

Map<String, dynamic> _asStringKeyedMap(dynamic value) {
  if (value is! Map) return <String, dynamic>{};
  return value.map((key, item) => MapEntry(key.toString(), item));
}

/// Prefer API `name`, then profile name fields.
String doctorDisplayName(Map<String, dynamic> doctor) {
  for (final key in ['name', 'displayName']) {
    final value = doctor[key]?.toString().trim() ?? '';
    if (value.isNotEmpty) return value;
  }
  final parts = [
    doctor['firstName'],
    doctor['middleName'],
    doctor['lastName'],
  ]
      .map((part) => part?.toString().trim() ?? '')
      .where((part) => part.isNotEmpty)
      .toList();
  if (parts.isNotEmpty) return parts.join(' ');
  return 'Specialist';
}

String? doctorPhotoUrl(Map<String, dynamic> doctor) {
  for (final key in ['photoURL', 'photoUrl', 'imageUrl', 'avatarUrl']) {
    final value = doctor[key]?.toString().trim() ?? '';
    if (value.isNotEmpty) return value;
  }
  return null;
}

List<String> _specialtyLabels(Map<String, dynamic> doctor) {
  final raw = doctor['specialties'];
  if (raw is List) {
    return raw
        .map((item) => item?.toString().trim() ?? '')
        .where((item) => item.isNotEmpty)
        .toList();
  }
  if (raw is String && raw.trim().isNotEmpty) {
    return raw
        .split(',')
        .map((item) => item.trim())
        .where((item) => item.isNotEmpty)
        .toList();
  }
  final legacy = doctor['specialty']?.toString().trim() ?? '';
  if (legacy.isEmpty) return [];
  return legacy
      .split(',')
      .map((item) => item.trim())
      .where((item) => item.isNotEmpty)
      .toList();
}

Map<String, dynamic> normalizeDoctor(Map<String, dynamic> doctor) {
  final specialties = _specialtyLabels(doctor);
  final name = doctorDisplayName(doctor);
  final photo = doctorPhotoUrl(doctor) ?? '';

  return {
    ...doctor,
    'name': name,
    'specialties': specialties,
    'specialty': specialties.join(', '),
    'photoURL': photo,
    'imageUrl': photo,
  };
}

Future<List<Map<String, dynamic>>> fetchDoctors({String? specialty}) async {
  var url = ApiConfig.doctorsUrl;
  final trimmedSpecialty = specialty?.trim();
  if (trimmedSpecialty != null && trimmedSpecialty.isNotEmpty) {
    url = '$url?specialty=${Uri.encodeQueryComponent(trimmedSpecialty)}';
  }

  final json = await apiRequest(url, skipAuth: true);
  final data = json['data'];
  if (data is! List) return [];

  return data
      .map(_asStringKeyedMap)
      .where((item) => item.isNotEmpty)
      .map(normalizeDoctor)
      .where((doctor) {
        // Keep rows that at least have an id or a real name.
        final id = doctor['id']?.toString().trim() ?? '';
        final name = doctor['name']?.toString().trim() ?? '';
        return id.isNotEmpty || (name.isNotEmpty && name != 'Specialist');
      })
      .toList();
}

Set<String> doctorSpecialtySet(Map<String, dynamic> doctor) {
  final raw = doctor['specialties'];
  if (raw is List) {
    return raw
        .map((item) => item?.toString().trim().toLowerCase())
        .whereType<String>()
        .where((specialty) => specialty.isNotEmpty)
        .toSet();
  }
  if (raw is String && raw.trim().isNotEmpty) {
    return raw
        .split(',')
        .map((item) => item.trim().toLowerCase())
        .where((item) => item.isNotEmpty)
        .toSet();
  }

  final legacy = doctor['specialty']?.toString().trim().toLowerCase() ?? '';
  if (legacy.isEmpty) return {};
  if (legacy.contains(',')) {
    return legacy
        .split(',')
        .map((item) => item.trim())
        .where((item) => item.isNotEmpty)
        .toSet();
  }
  return {legacy};
}

bool specialtiesLooselyMatch(String doctorSpecialty, String serviceSpecialty) {
  final doctor = doctorSpecialty.trim().toLowerCase();
  final service = serviceSpecialty.trim().toLowerCase();
  if (doctor.isEmpty || service.isEmpty) return false;
  if (doctor == service) return true;
  if (doctor.contains(service) || service.contains(doctor)) return true;
  return false;
}

String formatDoctorSpecialties(Map<String, dynamic> doctor) {
  final raw = doctor['specialties'];
  if (raw is List && raw.isNotEmpty) {
    return raw
        .map((item) => item?.toString().trim())
        .whereType<String>()
        .where((specialty) => specialty.isNotEmpty)
        .join(', ');
  }
  if (raw is String && raw.trim().isNotEmpty) {
    return raw.trim();
  }

  return doctor['specialty']?.toString().trim() ?? '';
}

List<Map<String, dynamic>> filterDoctorsBySpecialty(
  List<Map<String, dynamic>> doctors,
  String? specialty,
) {
  final normalized = specialty?.trim().toLowerCase();
  if (normalized == null || normalized.isEmpty) return [];

  return doctors.where((doctor) {
    return doctorSpecialtySet(doctor).contains(normalized);
  }).toList();
}

Set<String> specialtiesFromServices(List<Map<String, dynamic>> services) {
  return services
      .map((service) => service['specialty']?.toString().trim())
      .whereType<String>()
      .where((specialty) => specialty.isNotEmpty)
      .map((specialty) => specialty.toLowerCase())
      .toSet();
}

List<Map<String, dynamic>> filterDoctorsForServiceSpecialties(
  List<Map<String, dynamic>> doctors,
  Set<String> serviceSpecialties, {
  bool requireAll = false,
}) {
  if (serviceSpecialties.isEmpty) return [];

  return doctors.where((doctor) {
    final doctorSpecialties = doctorSpecialtySet(doctor);
    if (doctorSpecialties.isEmpty) return false;

    bool matches(String serviceSpecialty) {
      return doctorSpecialties.any(
        (doctorSpecialty) => specialtiesLooselyMatch(doctorSpecialty, serviceSpecialty),
      );
    }

    if (requireAll) {
      return serviceSpecialties.every(matches);
    }

    return serviceSpecialties.any(matches);
  }).toList();
}

List<Map<String, dynamic>> filterDoctorsForSelectedServices(
  List<Map<String, dynamic>> doctors,
  List<Map<String, dynamic>> services,
  List<String> selectedServiceNames,
) {
  final selectedNames =
      selectedServiceNames.map((name) => name.trim().toLowerCase()).toSet();
  final specialties = services
      .where((service) {
        final name = service['name']?.toString().trim().toLowerCase() ?? '';
        return selectedNames.contains(name);
      })
      .map((service) => service['specialty']?.toString().trim().toLowerCase())
      .whereType<String>()
      .where((specialty) => specialty.isNotEmpty)
      .toSet();

  return filterDoctorsForServiceSpecialties(
    doctors,
    specialties,
    requireAll: true,
  );
}

List<Map<String, dynamic>> selectedServiceRecords(
  List<Map<String, dynamic>> services,
  List<String> selectedServiceNames,
) {
  final selectedNames =
      selectedServiceNames.map((name) => name.trim().toLowerCase()).toSet();
  return services.where((service) {
    final name = service['name']?.toString().trim().toLowerCase() ?? '';
    return selectedNames.contains(name);
  }).toList();
}

/// Resolves the admin-assigned default doctor for a service (by id or name).
Map<String, dynamic>? findAssignedDoctorForService(
  List<Map<String, dynamic>> doctors,
  Map<String, dynamic> service,
) {
  final assignedId = service['assignedDoctorId']?.toString().trim() ?? '';
  final assignedName =
      service['assignedDoctorName']?.toString().trim().toLowerCase() ?? '';
  if (assignedId.isEmpty && assignedName.isEmpty) return null;

  for (final doctor in doctors) {
    final id = doctor['id']?.toString().trim() ?? '';
    final name = doctor['name']?.toString().trim().toLowerCase() ?? '';
    if (assignedId.isNotEmpty && id.isNotEmpty && assignedId == id) {
      return doctor;
    }
    if (assignedName.isNotEmpty && name.isNotEmpty && assignedName == name) {
      return doctor;
    }
  }
  return null;
}

/// Unique default doctors for the selected services (admin-assigned on each service).
/// Returns an empty list if any selected service has no resolvable assigned doctor.
List<Map<String, dynamic>> resolveAssignedDoctorsForSelectedServices(
  List<Map<String, dynamic>> doctors,
  List<Map<String, dynamic>> services,
  List<String> selectedServiceNames,
) {
  final selected = selectedServiceRecords(services, selectedServiceNames);
  if (selected.isEmpty) return [];

  final unique = <Map<String, dynamic>>[];
  final seen = <String>{};

  for (final service in selected) {
    final doctor = findAssignedDoctorForService(doctors, service);
    if (doctor == null) return [];
    final key = (doctor['id']?.toString().trim().isNotEmpty == true)
        ? doctor['id'].toString().trim()
        : (doctor['name']?.toString().trim() ?? '');
    if (key.isEmpty) return [];
    if (seen.add(key.toLowerCase())) {
      unique.add(doctor);
    }
  }

  return unique;
}
