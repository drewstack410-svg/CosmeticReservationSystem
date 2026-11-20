import 'package:flutter/material.dart';
import 'package:flutter/gestures.dart';

import '../theme/app_palette.dart';

class CreateAccountStep extends StatefulWidget {
  final GlobalKey<FormState> formKey;
  final TextEditingController firstNameController;
  final TextEditingController middleNameController;
  final TextEditingController lastNameController;
  final TextEditingController emailController;
  final TextEditingController passwordController;
  final TextEditingController confirmPasswordController;
  final TextEditingController phoneController;
  final bool acceptedTerms;
  final ValueChanged<bool> onTermsChanged;

  const CreateAccountStep({
    required this.formKey,
    required this.firstNameController,
    required this.middleNameController,
    required this.lastNameController,
    required this.emailController,
    required this.passwordController,
    required this.confirmPasswordController,
    required this.phoneController,
    required this.acceptedTerms,
    required this.onTermsChanged,
    Key? key,
  }) : super(key: key);

  @override
  State<CreateAccountStep> createState() => _CreateAccountStepState();
}

class _CreateAccountStepState extends State<CreateAccountStep> {
  bool _obscurePassword = true;
  bool _obscureConfirmPassword = true;

  String? _validateName(String? value, String label, {bool required = false}) {
    final trimmed = value?.trim() ?? '';
    if (trimmed.isEmpty) {
      return required ? 'Please enter your $label' : null;
    }
    if (!RegExp(r'^[a-zA-Z\s]+$').hasMatch(trimmed)) {
      return '$label should only contain letters and spaces';
    }
    return null;
  }

  String? _validateEmail(String? value) {
    if (value == null || value.isEmpty) return 'Please enter an email';
    if (!RegExp(r'^[^@]+@[^@]+\.[^@]+').hasMatch(value)) return 'Enter a valid email';
    return null;
  }

  String? _validatePassword(String? value) {
    if (value == null || value.isEmpty) return 'Please enter a password';
    if (value.length < 8) return 'Password must be at least 8 characters';
    if (!RegExp(r'^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#\$&*~]).{8,}$').hasMatch(value)) {
      return 'Password must contain upper, lower, number & special character';
    }
    return null;
  }

  String? _validateConfirmPassword(String? value) {
    if (value == null || value.isEmpty) return 'Please confirm your password';
    if (value != widget.passwordController.text) return 'Passwords do not match';
    return null;
  }

  void _showTermsDialog() {
    showDialog(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('Terms and Conditions'),
        content: SingleChildScrollView(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: const [
              Text(
                'Terms and Conditions for Cosmetic Reservation System',
                style: TextStyle(fontWeight: FontWeight.bold, fontSize: 16),
              ),
              SizedBox(height: 16),
              Text(
                '1. Acceptance of Terms',
                style: TextStyle(fontWeight: FontWeight.bold),
              ),
              Text(
                'By creating an account and using Cosmetic Reservation System, you agree to these terms and conditions.',
              ),
              SizedBox(height: 12),
              Text(
                '2. Appointment Booking',
                style: TextStyle(fontWeight: FontWeight.bold),
              ),
              Text(
                '• All appointments must be booked at least 1 day in advance.\n'
                '• Appointments are subject to availability.\n'
                '• Please arrive 15 minutes before your scheduled appointment.',
              ),
              SizedBox(height: 12),
              Text(
                '3. Cancellation and No-Show',
                style: TextStyle(fontWeight: FontWeight.bold),
              ),
              Text(
                '• There are no cancellation or no-show penalties.\n'
                '• If a reservation fee was already paid and you do not arrive, no additional charge is applied.\n'
                '• If you only reserved and do not arrive, the appointment is cancelled or can be rescheduled.',
              ),
              SizedBox(height: 12),
              Text(
                '4. Privacy and Data Protection',
                style: TextStyle(fontWeight: FontWeight.bold),
              ),
              Text(
                '• Your personal and medical information will be kept confidential.\n'
                '• We collect and store your data securely for appointment management.',
              ),
              SizedBox(height: 12),
              Text(
                '5. User Responsibilities',
                style: TextStyle(fontWeight: FontWeight.bold),
              ),
              Text(
                '• You must provide accurate and up-to-date information.\n'
                '• You are responsible for maintaining the confidentiality of your account.\n'
                '• You must not share your account with others.',
              ),
              SizedBox(height: 12),
              Text(
                '6. Service Modifications',
                style: TextStyle(fontWeight: FontWeight.bold),
              ),
              Text(
                'We reserve the right to modify or discontinue services with or without notice.',
              ),
              SizedBox(height: 12),
              Text(
                '7. Contact',
                style: TextStyle(fontWeight: FontWeight.bold),
              ),
              Text(
                'For questions or concerns, please contact us through the feedback feature in the app.',
              ),
            ],
          ),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context),
            child: const Text('Close'),
          ),
        ],
      ),
    );
  }

  String? _validatePhone(String? value) {
    if (value == null || value.isEmpty) return 'Please enter your phone number';
    // Philippine formats: +639XXXXXXXXX or 09XXXXXXXXX
    if (!RegExp(r'^(09\d{9}|\+639\d{9})$').hasMatch(value)) {
      return 'Enter a valid Philippine phone number';
    }
    return null;
  }

  @override
  Widget build(BuildContext context) {
    return Form(
      key: widget.formKey,
      child: Column(
        children: [
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Expanded(
                child: TextFormField(
                  controller: widget.firstNameController,
                  decoration: const InputDecoration(
                    labelText: 'First name',
                    prefixIcon: Icon(Icons.person_outline),
                  ),
                  validator: (value) => _validateName(value, 'first name', required: true),
                  textInputAction: TextInputAction.next,
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: TextFormField(
                  controller: widget.middleNameController,
                  decoration: const InputDecoration(
                    labelText: 'Middle name',
                    prefixIcon: Icon(Icons.person_outline),
                  ),
                  validator: (value) => _validateName(value, 'middle name'),
                  textInputAction: TextInputAction.next,
                ),
              ),
            ],
          ),
          const SizedBox(height: 16),
          TextFormField(
            controller: widget.lastNameController,
            decoration: const InputDecoration(
              labelText: 'Last name',
              prefixIcon: Icon(Icons.person),
            ),
            validator: (value) => _validateName(value, 'last name', required: true),
            textInputAction: TextInputAction.next,
          ),
          const SizedBox(height: 16),
          TextFormField(
            controller: widget.emailController,
            decoration: const InputDecoration(
              labelText: 'Email',
              prefixIcon: Icon(Icons.email),
            ),
            keyboardType: TextInputType.emailAddress,
            validator: _validateEmail,
            textInputAction: TextInputAction.next,
          ),
          const SizedBox(height: 16),
          TextFormField(
            controller: widget.passwordController,
            decoration: InputDecoration(
              labelText: 'Password',
              prefixIcon: const Icon(Icons.lock),
              suffixIcon: IconButton(
                tooltip: _obscurePassword ? 'Show password' : 'Hide password',
                onPressed: () {
                  setState(() => _obscurePassword = !_obscurePassword);
                },
                icon: Icon(
                  _obscurePassword ? Icons.visibility_off : Icons.visibility,
                ),
              ),
            ),
            obscureText: _obscurePassword,
            validator: _validatePassword,
            textInputAction: TextInputAction.next,
          ),
          const SizedBox(height: 16),
          TextFormField(
            controller: widget.confirmPasswordController,
            decoration: InputDecoration(
              labelText: 'Confirm Password',
              prefixIcon: const Icon(Icons.lock_outline),
              suffixIcon: IconButton(
                tooltip: _obscureConfirmPassword ? 'Show password' : 'Hide password',
                onPressed: () {
                  setState(() => _obscureConfirmPassword = !_obscureConfirmPassword);
                },
                icon: Icon(
                  _obscureConfirmPassword ? Icons.visibility_off : Icons.visibility,
                ),
              ),
            ),
            obscureText: _obscureConfirmPassword,
            validator: _validateConfirmPassword,
            textInputAction: TextInputAction.next,
          ),
          const SizedBox(height: 16),
          TextFormField(
            controller: widget.phoneController,
            decoration: const InputDecoration(
              labelText: 'Phone Number',
              prefixIcon: Icon(Icons.phone),
            ),
            keyboardType: TextInputType.phone,
            validator: _validatePhone,
            textInputAction: TextInputAction.done,
          ),
          const SizedBox(height: 20),
          // Terms and Conditions Checkbox
          Row(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Checkbox(
                value: widget.acceptedTerms,
                onChanged: (value) => widget.onTermsChanged(value ?? false),
                activeColor: livePalette.primary,
              ),
              Expanded(
                child: Padding(
                  padding: const EdgeInsets.only(top: 12.0),
                  child: RichText(
                    text: TextSpan(
                      style: TextStyle(color: livePalette.text, fontSize: 14),
                      children: [
                        const TextSpan(text: 'I agree to the '),
                        TextSpan(
                          text: 'Terms and Conditions',
                          style: TextStyle(
                            color: livePalette.primary,
                            fontWeight: FontWeight.bold,
                            decoration: TextDecoration.underline,
                          ),
                          recognizer: TapGestureRecognizer()
                            ..onTap = _showTermsDialog,
                        ),
                      ],
                    ),
                  ),
                ),
              ),
            ],
          ),
          if (!widget.acceptedTerms)
            Padding(
              padding: const EdgeInsets.only(left: 12.0, top: 4.0),
              child: Align(
                alignment: Alignment.centerLeft,
                child: Text(
                  'Please accept the terms and conditions to continue',
                  style: TextStyle(
                    color: livePalette.error,
                    fontSize: 12,
                  ),
                ),
              ),
            ),
        ],
      ),
    );
  }
}
