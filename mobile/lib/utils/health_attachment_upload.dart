import 'dart:io';
import 'dart:typed_data';

import 'package:firebase_storage/firebase_storage.dart';
import 'package:path/path.dart' as p;

const int maxHealthAttachmentBytes = 5 * 1024 * 1024;

String? validateHealthAttachment({
  required int byteLength,
  required String filePath,
}) {
  if (byteLength > maxHealthAttachmentBytes) {
    return 'Each file must be 5 MB or smaller';
  }

  final ext = p.extension(filePath).replaceFirst('.', '').toLowerCase();
  final normalizedExt = ext == 'jpeg' ? 'jpg' : ext;
  if (!{'jpg', 'png', 'webp', 'pdf'}.contains(normalizedExt)) {
    return 'Use PNG, JPG, WebP, or PDF';
  }

  return null;
}

String _contentTypeForExtension(String ext) {
  switch (ext) {
    case 'png':
      return 'image/png';
    case 'webp':
      return 'image/webp';
    case 'pdf':
      return 'application/pdf';
    default:
      return 'image/jpeg';
  }
}

Future<Map<String, String>> uploadHealthAttachment({
  required String userId,
  required List<int> bytes,
  required String filePath,
}) async {
  final validationError = validateHealthAttachment(
    byteLength: bytes.length,
    filePath: filePath,
  );
  if (validationError != null) {
    throw Exception(validationError);
  }

  final fileName = p.basename(filePath);
  final ext = p.extension(filePath).replaceFirst('.', '').toLowerCase();
  final normalizedExt = ext == 'jpeg' ? 'jpg' : ext;
  final storagePath =
      'users/$userId/health-attachments/${DateTime.now().millisecondsSinceEpoch}_$fileName';

  final ref = FirebaseStorage.instance.ref().child(storagePath);
  await ref.putData(
    Uint8List.fromList(bytes),
    SettableMetadata(
      contentType: _contentTypeForExtension(normalizedExt),
      cacheControl: 'public,max-age=31536000',
    ),
  );

  final url = await ref.getDownloadURL();
  return {
    'id': 'attachment-${DateTime.now().millisecondsSinceEpoch}',
    'name': fileName,
    'url': url,
  };
}

Future<List<Map<String, String>>> uploadHealthAttachments({
  required String userId,
  required List<File> files,
}) async {
  final uploaded = <Map<String, String>>[];

  for (final file in files) {
    final bytes = await file.readAsBytes();
    final item = await uploadHealthAttachment(
      userId: userId,
      bytes: bytes,
      filePath: file.path,
    );
    uploaded.add(item);
  }

  return uploaded;
}
