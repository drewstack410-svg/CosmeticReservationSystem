import 'dart:io';
import 'dart:math';
import 'package:flutter/material.dart';
import 'package:image_picker/image_picker.dart';
import 'package:flutter_exif_rotation/flutter_exif_rotation.dart';
import 'package:firebase_storage/firebase_storage.dart';
import '../models/valid_id.dart';
import '../utils/image_url.dart';
import '../theme/app_palette.dart';

typedef OnValidIdUploaded = void Function(ValidId validId);

class ValidIDStep extends StatefulWidget {
  final GlobalKey<FormState> formKey;
  final OnValidIdUploaded onValidIdUploaded;

  const ValidIDStep({
    required this.formKey,
    required this.onValidIdUploaded,
    Key? key,
  }) : super(key: key);

  @override
  State<ValidIDStep> createState() => _ValidIDStepState();
}

class _ValidIDStepState extends State<ValidIDStep> {
  bool _isUploading = false;
  String? _imageUrlToShow;

  Future<void> _uploadValidId() async {
    if (!widget.formKey.currentState!.validate()) return;

    setState(() => _isUploading = true);

    try {
      final image = await ImagePicker().pickImage(source: ImageSource.gallery);
      if (image == null) {
        setState(() => _isUploading = false);
        return;
      }

      final rotatedImage =
          await FlutterExifRotation.rotateImage(path: image.path);
      final bytes = await File(rotatedImage.path).readAsBytes();

      final randomNumber = 10000 + Random().nextInt(10000);
      final ref =
          FirebaseStorage.instance.ref().child('ids/id_$randomNumber.jpg');
      final snapshot = await ref.putData(bytes);
      final downloadUrl = await snapshot.ref.getDownloadURL();

      final validId = ValidId(
        name: 'ID$randomNumber',
        imageUrl: downloadUrl,
      );

      widget.onValidIdUploaded(validId);

      setState(() {
        _imageUrlToShow = downloadUrl;
      });
    } catch (e) {
      setState(() => _imageUrlToShow = null);
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text('ID upload failed: $e'),
          backgroundColor: livePalette.error,
        ),
      );
    } finally {
      setState(() => _isUploading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Form(
      key: widget.formKey,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.center,
        children: [
          if (isHttpImageUrl(_imageUrlToShow))
            ClipRRect(
              borderRadius: BorderRadius.circular(10),
              child: Image.network(
                _imageUrlToShow!,
                width: 200,
                height: 200,
                fit: BoxFit.cover,
                errorBuilder: (context, error, stackTrace) => Icon(
                  Icons.broken_image,
                  size: 80,
                  color: livePalette.textMuted,
                ),
              ),
            ),
          const SizedBox(height: 20),
          ElevatedButton.icon(
            icon: _isUploading
                ? SizedBox(
                    width: 20,
                    height: 20,
                    child: CircularProgressIndicator(
                      strokeWidth: 2,
                      color: livePalette.primaryContrast,
                    ),
                  )
                : const Icon(Icons.upload_file),
            label: Text(_isUploading ? 'Processing...' : 'Upload Valid ID'),
            onPressed: _isUploading ? null : _uploadValidId,
            style: ElevatedButton.styleFrom(
              padding: const EdgeInsets.symmetric(vertical: 10, horizontal: 24),
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(12),
              ),
            ),
          ),
        ],
      ),
    );
  }
}
