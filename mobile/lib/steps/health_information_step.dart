import 'dart:io';

import 'package:file_picker/file_picker.dart';
import 'package:flutter/material.dart';
import 'package:path/path.dart' as p;

import '../utils/health_attachment_upload.dart';
import '../theme/app_palette.dart';

typedef OnHealthAttachmentsChanged = void Function(List<File> files);

class HealthInformationStep extends StatefulWidget {
  final GlobalKey<FormState> formKey;
  final TextEditingController allergiesController;
  final TextEditingController medicationsController;
  final TextEditingController medicalHistoryController;
  final OnHealthAttachmentsChanged onAttachmentsChanged;

  const HealthInformationStep({
    required this.formKey,
    required this.allergiesController,
    required this.medicationsController,
    required this.medicalHistoryController,
    required this.onAttachmentsChanged,
    super.key,
  });

  @override
  State<HealthInformationStep> createState() => _HealthInformationStepState();
}

class _HealthInformationStepState extends State<HealthInformationStep> {
  final List<File> _attachments = [];
  String? _attachmentError;

  Future<void> _pickAttachments() async {
    final result = await FilePicker.platform.pickFiles(
      allowMultiple: true,
      type: FileType.custom,
      allowedExtensions: const ['jpg', 'jpeg', 'png', 'webp', 'pdf'],
    );

    if (result == null) return;

    final nextFiles = <File>[];
    String? error;

    for (final file in result.files) {
      if (file.path == null) continue;

      final localFile = File(file.path!);
      final bytes = await localFile.length();
      final validationError = validateHealthAttachment(
        byteLength: bytes,
        filePath: file.path!,
      );

      if (validationError != null) {
        error = '${p.basename(file.path!)}: $validationError';
        continue;
      }

      nextFiles.add(localFile);
    }

    if (!mounted) return;

    setState(() {
      if (error != null) {
        _attachmentError = error;
      } else {
        _attachmentError = null;
      }

      if (nextFiles.isNotEmpty) {
        _attachments.addAll(nextFiles);
        widget.onAttachmentsChanged(List<File>.from(_attachments));
      }
    });
  }

  void _removeAttachment(int index) {
    setState(() {
      _attachments.removeAt(index);
      _attachmentError = null;
      widget.onAttachmentsChanged(List<File>.from(_attachments));
    });
  }

  String? _validateOptionalText(String? value, String fieldName) {
    if (value == null || value.trim().isEmpty) return null;
    if (!RegExp(r'^[a-zA-Z0-9\s.,/\-()+]+$').hasMatch(value)) {
      return '$fieldName contains invalid characters';
    }
    return null;
  }

  @override
  Widget build(BuildContext context) {
    return Form(
      key: widget.formKey,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            'Share allergies, medications, and treatment history so our team can serve you safely. Attachments are optional.',
            style: TextStyle(color: livePalette.textMuted, fontSize: 14),
          ),
          const SizedBox(height: 16),
          TextFormField(
            controller: widget.allergiesController,
            decoration: const InputDecoration(
              labelText: 'Allergies',
              prefixIcon: Icon(Icons.warning_amber_outlined),
              border: OutlineInputBorder(),
            ),
            validator: (value) => _validateOptionalText(value, 'Allergies'),
          ),
          const SizedBox(height: 16),
          TextFormField(
            controller: widget.medicationsController,
            decoration: const InputDecoration(
              labelText: 'Medications',
              prefixIcon: Icon(Icons.medication_outlined),
              border: OutlineInputBorder(),
            ),
            validator: (value) => _validateOptionalText(value, 'Medications'),
          ),
          const SizedBox(height: 16),
          TextFormField(
            controller: widget.medicalHistoryController,
            decoration: const InputDecoration(
              labelText: 'Medical / Treatment History',
              prefixIcon: Icon(Icons.history_edu),
              border: OutlineInputBorder(),
            ),
            validator: (value) => _validateOptionalText(value, 'Medical history'),
            maxLines: 4,
          ),
          const SizedBox(height: 20),
          Text(
            'Attachments (optional)',
            style: Theme.of(context).textTheme.titleSmall,
          ),
          const SizedBox(height: 8),
          Text(
            'PNG, JPG, WebP, or PDF up to 5 MB each',
            style: TextStyle(color: livePalette.textMuted, fontSize: 12),
          ),
          const SizedBox(height: 12),
          OutlinedButton.icon(
            onPressed: _pickAttachments,
            icon: const Icon(Icons.attach_file),
            label: const Text('Add attachment'),
          ),
          if (_attachmentError != null) ...[
            const SizedBox(height: 8),
            Text(
              _attachmentError!,
              style: TextStyle(color: livePalette.error, fontSize: 12),
            ),
          ],
          if (_attachments.isNotEmpty) ...[
            const SizedBox(height: 12),
            Wrap(
              spacing: 8,
              runSpacing: 8,
              children: List.generate(_attachments.length, (index) {
                final file = _attachments[index];
                return InputChip(
                  label: Text(p.basename(file.path)),
                  onDeleted: () => _removeAttachment(index),
                );
              }),
            ),
          ],
        ],
      ),
    );
  }
}
