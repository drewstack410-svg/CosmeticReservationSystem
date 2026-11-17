import 'dart:typed_data';

import 'package:firebase_storage/firebase_storage.dart';

const int maxProfilePhotoBytes = 2 * 1024 * 1024;
const Set<String> _allowedExtensions = {'jpg', 'jpeg', 'png', 'webp'};

String? validateProfilePhoto({
  required int byteLength,
  required String filePath,
}) {
  if (byteLength > maxProfilePhotoBytes) {
    return 'Photo must be 2 MB or smaller';
  }

  final ext = _extensionFromPath(filePath);
  if (!_allowedExtensions.contains(ext)) {
    return 'Use PNG, JPG, or WebP';
  }

  return null;
}

String _extensionFromPath(String path) {
  final parts = path.split('.');
  if (parts.length < 2) return 'jpg';
  var ext = parts.last.toLowerCase();
  if (ext == 'jpeg') ext = 'jpg';
  return ext;
}

String _contentTypeForExtension(String ext) {
  switch (ext) {
    case 'png':
      return 'image/png';
    case 'webp':
      return 'image/webp';
    default:
      return 'image/jpeg';
  }
}

/// Upload profile photo to Firebase Storage — mirrors web `userPhotoUpload.js`.
Future<String> uploadUserPhoto({
  required String userId,
  required List<int> bytes,
  required String filePath,
}) async {
  final validationError = validateProfilePhoto(
    byteLength: bytes.length,
    filePath: filePath,
  );
  if (validationError != null) {
    throw Exception(validationError);
  }

  final ext = _extensionFromPath(filePath);
  final ref = FirebaseStorage.instance.ref().child('users/$userId/avatar.$ext');

  await ref.putData(
    Uint8List.fromList(bytes),
    SettableMetadata(
      contentType: _contentTypeForExtension(ext),
      cacheControl: 'public,max-age=31536000',
    ),
  );

  return ref.getDownloadURL();
}
