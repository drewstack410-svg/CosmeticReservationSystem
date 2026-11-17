import 'dart:io';

import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:firebase_auth/firebase_auth.dart';
import 'package:flutter/material.dart';
import 'package:fluttertoast/fluttertoast.dart';
import 'package:shared_preferences/shared_preferences.dart';

import '../api/auth_api.dart';
import '../config/api_client.dart';
import '../services/push_notifications.dart';
import '../steps/create_account_step.dart';
import '../steps/health_information_step.dart';
import '../steps/personal_details_step.dart';
import '../steps/verify_email_step.dart';
import '../theme/app_palette.dart';
import '../utils/health_attachment_upload.dart';
import 'dashboard.dart';

class SignUpPage extends StatefulWidget {
  const SignUpPage({super.key});

  @override
  State<SignUpPage> createState() => _SignUpPageState();
}

class _SignUpPageState extends State<SignUpPage> {
  static const _stepMeta = [
    ('Create account', 'Set up your login details'),
    ('Verify email', 'Enter the code we sent to your inbox'),
    ('Personal details', 'Tell us a bit about yourself'),
    ('Health information', 'Allergies, medications, and attachments'),
  ];

  int _currentStep = 0;
  List<File> _healthAttachments = [];

  final _formKeys = [
    GlobalKey<FormState>(),
    GlobalKey<FormState>(),
    GlobalKey<FormState>(),
    GlobalKey<FormState>(),
  ];

  final _firstNameController = TextEditingController();
  final _middleNameController = TextEditingController();
  final _lastNameController = TextEditingController();
  final _emailController = TextEditingController();
  final _passwordController = TextEditingController();
  final confirmPasswordController = TextEditingController();
  final _otpController = TextEditingController();
  final _phoneController = TextEditingController();
  final _dobController = TextEditingController();
  final _allergiesController = TextEditingController();
  final _medicationsController = TextEditingController();
  final _medicalHistoryController = TextEditingController();

  String? _selectedGender;
  bool _isLoading = false;
  bool _acceptedTerms = false;
  bool _emailVerified = false;
  String? _otpInfo;

  int get _stepCount => _stepMeta.length;
  bool get _isLastStep => _currentStep >= _stepCount - 1;
  double get _progressValue => (_currentStep + 1) / _stepCount;

  void _onGenderChanged(String gender) {
    setState(() {
      _selectedGender = gender;
    });
  }

  void _onBack() {
    if (_currentStep > 0) {
      setState(() => _currentStep -= 1);
    } else {
      Navigator.pop(context);
    }
  }

  void _onContinue() {
    if (_isLoading) return;

    final form = _formKeys[_currentStep].currentState!;

    if (_currentStep == 0 && !_acceptedTerms) {
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: const Text('Please accept the terms and conditions to continue'),
          backgroundColor: livePalette.error,
        ),
      );
      return;
    }

    if (!form.validate()) return;

    if (_currentStep == 0) {
      _sendSignupOtp();
      return;
    }

    if (_currentStep == 1) {
      _verifySignupOtp();
      return;
    }

    if (_isLastStep) {
      _saveToFirestore();
    } else {
      setState(() => _currentStep += 1);
    }
  }

  Future<void> _sendSignupOtp({bool resend = false}) async {
    setState(() => _isLoading = true);

    try {
      final message = await sendSignupVerificationOtp(_emailController.text.trim());
      if (!mounted) return;
      setState(() {
        _otpInfo = message;
        _emailVerified = false;
        if (!resend) {
          _otpController.clear();
          _currentStep = 1;
        }
      });
    } on ApiException catch (error) {
      if (!mounted) return;
      if (!resend && isOtpCooldownError(error)) {
        setState(() {
          _otpInfo = error.message;
          _currentStep = 1;
        });
      } else {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text(error.message)),
        );
      }
    } catch (_) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Failed to send verification code.')),
      );
    } finally {
      if (mounted) {
        setState(() => _isLoading = false);
      }
    }
  }

  Future<void> _verifySignupOtp() async {
    setState(() => _isLoading = true);

    try {
      await verifySignupOtp(
        email: _emailController.text.trim(),
        otp: _otpController.text.trim(),
      );
      if (!mounted) return;
      setState(() {
        _emailVerified = true;
        _currentStep += 1;
      });
    } on ApiException catch (error) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(error.message)),
      );
    } catch (_) {
      if (!mounted) return;
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Invalid or expired verification code.')),
      );
    } finally {
      if (mounted) {
        setState(() => _isLoading = false);
      }
    }
  }

  Future<void> _saveToFirestore() async {
    if (!_emailVerified) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(
          content: Text('Verify your email with the code we sent before creating an account.'),
        ),
      );
      return;
    }

    setState(() => _isLoading = true);

    try {
      final email = _emailController.text.trim();
      final password = _passwordController.text.trim();
      final firstName = _firstNameController.text.trim();
      final middleName = _middleNameController.text.trim();
      final lastName = _lastNameController.text.trim();
      final displayName = [firstName, middleName, lastName]
          .where((part) => part.isNotEmpty)
          .join(' ');
      final dob = _dobController.text.trim();

      final credential = await FirebaseAuth.instance.createUserWithEmailAndPassword(
        email: email,
        password: password,
      );

      final uid = credential.user!.uid;

      List<Map<String, String>> healthAttachments = [];
      if (_healthAttachments.isNotEmpty) {
        healthAttachments = await uploadHealthAttachments(
          userId: uid,
          files: _healthAttachments,
        );
      }

      await FirebaseFirestore.instance.collection('users').doc(uid).set({
        'uid': uid,
        'email': email,
        'role': 'customer',
        'displayName': displayName,
        'firstName': firstName,
        'middleName': middleName,
        'lastName': lastName,
        'name': displayName,
        'phoneNumber': _phoneController.text.trim(),
        'dateOfBirth': dob,
        'birthDate': dob,
        'gender': _selectedGender ?? '',
        'allergies': _allergiesController.text.trim(),
        'medications': _medicationsController.text.trim(),
        'medicalHistory': _medicalHistoryController.text.trim(),
        if (healthAttachments.isNotEmpty) 'healthAttachments': healthAttachments,
        'createdAt': FieldValue.serverTimestamp(),
      });

      try {
        await completeSignupVerification();
      } catch (_) {
        // Profile is already created; emailVerified flag can catch up later.
      }

      try {
        final prefs = await SharedPreferences.getInstance();
        await prefs.setBool('is_logged_in', true);
        await prefs.setString('user_uid', uid);
      } catch (error) {
        debugPrint('Failed to persist signup session: $error');
      }

      try {
        await PushNotifications.start();
      } catch (error) {
        debugPrint('Failed to start push notifications: $error');
      }

      if (!mounted) return;

      Fluttertoast.showToast(msg: 'Account created successfully!');
      Navigator.pushAndRemoveUntil(
        context,
        MaterialPageRoute(
          builder: (context) => DashboardPage(userUid: uid),
        ),
        (route) => false,
      );
      return;
    } on FirebaseAuthException catch (e) {
      setState(() => _isLoading = false);
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(_signupErrorMessage(e))),
      );
    } catch (e) {
      setState(() => _isLoading = false);
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text('Failed to create account: $e')),
      );
    }
  }

  String _signupErrorMessage(FirebaseAuthException error) {
    switch (error.code) {
      case 'email-already-in-use':
        return 'An account with this email already exists.';
      case 'invalid-email':
        return 'Please enter a valid email address.';
      case 'weak-password':
        return 'Password must be at least 6 characters.';
      default:
        return error.message ?? 'Failed to create account.';
    }
  }

  Widget _buildStepContent() {
    switch (_currentStep) {
      case 0:
        return CreateAccountStep(
          formKey: _formKeys[0],
          firstNameController: _firstNameController,
          middleNameController: _middleNameController,
          lastNameController: _lastNameController,
          emailController: _emailController,
          passwordController: _passwordController,
          confirmPasswordController: confirmPasswordController,
          phoneController: _phoneController,
          acceptedTerms: _acceptedTerms,
          onTermsChanged: (value) {
            setState(() {
              _acceptedTerms = value;
            });
          },
        );
      case 1:
        return VerifyEmailStep(
          formKey: _formKeys[1],
          email: _emailController.text.trim(),
          otpController: _otpController,
          info: _otpInfo,
          sending: _isLoading,
          onResend: () => _sendSignupOtp(resend: true),
        );
      case 2:
        return PersonalDetailsStep(
          formKey: _formKeys[2],
          dobController: _dobController,
          initialGender: _selectedGender,
          onGenderChanged: _onGenderChanged,
        );
      default:
        return HealthInformationStep(
          formKey: _formKeys[3],
          allergiesController: _allergiesController,
          medicationsController: _medicationsController,
          medicalHistoryController: _medicalHistoryController,
          onAttachmentsChanged: (files) {
            setState(() {
              _healthAttachments = files;
            });
          },
        );
    }
  }

  @override
  void dispose() {
    _firstNameController.dispose();
    _middleNameController.dispose();
    _lastNameController.dispose();
    _emailController.dispose();
    _passwordController.dispose();
    confirmPasswordController.dispose();
    _otpController.dispose();
    _phoneController.dispose();
    _dobController.dispose();
    _allergiesController.dispose();
    _medicationsController.dispose();
    _medicalHistoryController.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final (title, subtitle) = _stepMeta[_currentStep];
    final bottomInset = MediaQuery.viewPaddingOf(context).bottom;

    return Scaffold(
      appBar: AppBar(
        leading: IconButton(
          icon: const Icon(Icons.arrow_back),
          onPressed: _isLoading ? null : _onBack,
        ),
        title: const Text('Sign up'),
        centerTitle: true,
      ),
      body: SafeArea(
        top: false,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Padding(
              padding: const EdgeInsets.fromLTRB(16, 8, 16, 0),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    'Step ${_currentStep + 1} of $_stepCount',
                    style: TextStyle(
                      fontSize: 13,
                      fontWeight: FontWeight.w600,
                      color: livePalette.textMuted,
                    ),
                  ),
                  const SizedBox(height: 10),
                  ClipRRect(
                    borderRadius: BorderRadius.zero,
                    child: LinearProgressIndicator(
                      value: _progressValue,
                      minHeight: 6,
                      backgroundColor: livePalette.backgroundAlt,
                      color: livePalette.primary,
                    ),
                  ),
                  const SizedBox(height: 20),
                  Text(
                    title,
                    style: TextStyle(
                      fontSize: 24,
                      fontWeight: FontWeight.w700,
                      color: livePalette.text,
                    ),
                  ),
                  const SizedBox(height: 6),
                  Text(
                    subtitle,
                    style: TextStyle(
                      fontSize: 14,
                      color: livePalette.textMuted,
                      height: 1.4,
                    ),
                  ),
                ],
              ),
            ),
            Expanded(
              child: SingleChildScrollView(
                padding: const EdgeInsets.fromLTRB(16, 20, 16, 16),
                child: _buildStepContent(),
              ),
            ),
            Padding(
              padding: EdgeInsets.fromLTRB(16, 8, 16, 16 + bottomInset),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  SizedBox(
                    width: double.infinity,
                    child: ElevatedButton(
                      onPressed: _isLoading ? null : _onContinue,
                      child: _isLoading
                          ? const SizedBox(
                              width: 24,
                              height: 24,
                              child: CircularProgressIndicator(strokeWidth: 2),
                            )
                          : Text(_isLastStep ? 'CREATE ACCOUNT' : 'CONTINUE'),
                    ),
                  ),
                  const SizedBox(height: 12),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      Text(
                        'Already have an account?',
                        style: TextStyle(color: livePalette.textMuted),
                      ),
                      TextButton(
                        onPressed: _isLoading ? null : () => Navigator.pop(context),
                        child: const Text('Sign in'),
                      ),
                    ],
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}
