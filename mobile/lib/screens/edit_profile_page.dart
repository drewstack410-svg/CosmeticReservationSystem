import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:flutter/material.dart';

import '../theme/app_palette.dart';
import '../utils/user_profile.dart';

class EditProfilePage extends StatefulWidget {
  final String userUid;
  final Map<String, dynamic> initialData;

  const EditProfilePage({
    super.key,
    required this.userUid,
    required this.initialData,
  });

  @override
  State<EditProfilePage> createState() => _EditProfilePageState();
}

class _EditProfilePageState extends State<EditProfilePage> {
  final _formKey = GlobalKey<FormState>();

  late TextEditingController nameController;
  late TextEditingController emailController;
  late TextEditingController addressController;
  late TextEditingController phoneController;
  late TextEditingController dobController;
  late TextEditingController genderController;
  late TextEditingController allergiesController;
  late TextEditingController medicationsController;
  late TextEditingController medicalHistoryController;

  bool isSaving = false;

  @override
  void initState() {
    super.initState();
    nameController = TextEditingController(text: UserProfile.displayName(widget.initialData));
    emailController = TextEditingController(text: widget.initialData['email'] ?? '');
    addressController = TextEditingController(text: UserProfile.address(widget.initialData));
    phoneController = TextEditingController(
      text: UserProfile.readField(widget.initialData, ['phoneNumber', 'phone'], fallback: ''),
    );
    dobController = TextEditingController(
      text: UserProfile.readField(
        widget.initialData,
        ['dateOfBirth', 'birthDate'],
        fallback: '',
      ),
    );
    genderController = TextEditingController(text: widget.initialData['gender'] ?? '');
    allergiesController = TextEditingController(text: widget.initialData['allergies'] ?? '');
    medicationsController = TextEditingController(text: widget.initialData['medications'] ?? '');
    medicalHistoryController = TextEditingController(text: widget.initialData['medicalHistory'] ?? '');
  }

  @override
  void dispose() {
    nameController.dispose();
    emailController.dispose();
    addressController.dispose();
    phoneController.dispose();
    dobController.dispose();
    genderController.dispose();
    allergiesController.dispose();
    medicationsController.dispose();
    medicalHistoryController.dispose();
    super.dispose();
  }

  Future<void> saveProfile() async {
    if (!_formKey.currentState!.validate()) return;

    setState(() => isSaving = true);

    try {
      final name = nameController.text.trim();
      final nameParts = name.split(RegExp(r'\s+')).where((part) => part.isNotEmpty).toList();
      final firstName = nameParts.isNotEmpty ? nameParts.first : '';
      final lastName = nameParts.length > 1 ? nameParts.sublist(1).join(' ') : '';
      final addressText = addressController.text.trim();
      final phoneText = phoneController.text.trim();

      final existingAddresses = widget.initialData['addresses'];
      List<Map<String, dynamic>> nextAddresses = [];
      if (existingAddresses is List) {
        nextAddresses = existingAddresses
            .whereType<Map>()
            .map((item) => Map<String, dynamic>.from(item))
            .toList();
      }

      if (addressText.isNotEmpty || phoneText.isNotEmpty) {
        if (nextAddresses.isEmpty) {
          nextAddresses = [
            {
              'id': 'addr_${DateTime.now().millisecondsSinceEpoch}',
              'contactFullName': name.isNotEmpty ? name : 'Address',
              'phone': phoneText,
              'streetName': addressText,
              'building': '',
              'houseNo': '',
              'formattedAddress': addressText,
              'isDefault': true,
            },
          ];
        } else {
          final index = nextAddresses.indexWhere((item) => item['isDefault'] == true);
          final target = index >= 0 ? index : 0;
          nextAddresses[target] = {
            ...nextAddresses[target],
            'contactFullName': name.isNotEmpty
                ? name
                : (nextAddresses[target]['contactFullName']?.toString() ?? 'Address'),
            'phone': phoneText.isNotEmpty
                ? phoneText
                : (nextAddresses[target]['phone']?.toString() ?? ''),
            'streetName': addressText.isNotEmpty
                ? addressText
                : (nextAddresses[target]['streetName']?.toString() ?? ''),
            'formattedAddress': addressText.isNotEmpty
                ? addressText
                : (nextAddresses[target]['formattedAddress']?.toString() ?? ''),
          };
        }
      }

      await FirebaseFirestore.instance.collection('users').doc(widget.userUid).update({
        'name': name,
        'displayName': name,
        'firstName': firstName,
        'lastName': lastName,
        'address': addressText,
        'phoneNumber': phoneText,
        'addresses': nextAddresses,
        'dateOfBirth': dobController.text.trim(),
        'birthDate': dobController.text.trim(),
        'gender': genderController.text.trim(),
        'allergies': allergiesController.text.trim(),
        'medications': medicationsController.text.trim(),
        'medicalHistory': medicalHistoryController.text.trim(),
      });

      if (!mounted) return;

      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Profile updated successfully')),
      );

      Navigator.pop(context, true);
    } catch (e) {
      debugPrint('Failed to update profile: $e');
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Failed to update profile')),
      );
    } finally {
      if (mounted) {
        setState(() => isSaving = false);
      }
    }
  }

  Widget _buildTextField(
    String label,
    TextEditingController controller, {
    bool enabled = true,
  }) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 12),
      child: TextFormField(
        enabled: enabled,
        controller: controller,
        decoration: InputDecoration(labelText: label),
        validator: (value) {
          if (value == null || value.trim().isEmpty) {
            return 'Please enter $label';
          }

          switch (label) {
            case 'Name':
              if (!RegExp(r'^[a-zA-Z\s]+$').hasMatch(value.trim())) {
                return 'Name must only contain letters and spaces';
              }
              break;
            case 'Email':
              final emailRegex = RegExp(r'^[\w-\.]+@([\w-]+\.)+[\w-]{2,4}$');
              if (!emailRegex.hasMatch(value.trim())) {
                return 'Enter a valid email address';
              }
              break;
            case 'Phone No.':
              final phone = value.trim();
              final isValid = RegExp(r'^(09\d{9}|\+639\d{9})$').hasMatch(phone);
              if (!isValid) {
                return 'Enter valid PH number: 09xxxxxxxxx or +639xxxxxxxxx';
              }
              break;
            case 'Date of Birth':
              if (!RegExp(r'^\d{4}-\d{2}-\d{2}$').hasMatch(value.trim())) {
                return 'Use format: YYYY-MM-DD';
              }
              break;
          }

          return null;
        },
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Edit profile'),
      ),
      body: isSaving
          ? Center(child: CircularProgressIndicator(color: livePalette.primary))
          : Form(
              key: _formKey,
              child: Column(
                children: [
                  Expanded(
                    child: ListView(
                      padding: const EdgeInsets.fromLTRB(16, 16, 16, 8),
                      children: [
                        Text(
                          'PERSONAL INFORMATION',
                          style: TextStyle(
                            fontSize: 11,
                            fontWeight: FontWeight.w700,
                            letterSpacing: 0.5,
                            color: livePalette.textMuted,
                          ),
                        ),
                        const SizedBox(height: 16),
                        _buildTextField('Name', nameController),
                        _buildTextField('Email', emailController, enabled: false),
                        _buildTextField('Address', addressController),
                        _buildTextField('Phone No.', phoneController),
                        _buildTextField('Date of Birth', dobController),
                        _buildTextField('Gender', genderController),
                        const SizedBox(height: 8),
                        Text(
                          'HEALTH INFORMATION',
                          style: TextStyle(
                            fontSize: 11,
                            fontWeight: FontWeight.w700,
                            letterSpacing: 0.5,
                            color: livePalette.textMuted,
                          ),
                        ),
                        const SizedBox(height: 16),
                        _buildTextField('Allergies', allergiesController),
                        _buildTextField('Medications', medicationsController),
                        _buildTextField('Medical/Treatment History', medicalHistoryController),
                      ],
                    ),
                  ),
                  SafeArea(
                    top: false,
                    child: Padding(
                      padding: const EdgeInsets.fromLTRB(16, 8, 16, 16),
                      child: SizedBox(
                        width: double.infinity,
                        child: ElevatedButton(
                          onPressed: saveProfile,
                          child: const Text('SAVE CHANGES'),
                        ),
                      ),
                    ),
                  ),
                ],
              ),
            ),
    );
  }
}
