import 'package:flutter/material.dart';

import '../api/auth_api.dart';
import '../config/api_client.dart';
import '../theme/app_palette.dart';

class ForgotPasswordDialog extends StatefulWidget {
  const ForgotPasswordDialog({super.key, this.initialEmail = ''});

  final String initialEmail;

  @override
  State<ForgotPasswordDialog> createState() => _ForgotPasswordDialogState();
}

class _ForgotPasswordDialogState extends State<ForgotPasswordDialog> {
  final _emailFormKey = GlobalKey<FormState>();
  final _resetFormKey = GlobalKey<FormState>();
  late final TextEditingController _emailController;
  final _otpController = TextEditingController();
  final _passwordController = TextEditingController();
  final _confirmPasswordController = TextEditingController();

  bool _isResetStep = false;
  bool _busy = false;
  bool _resetComplete = false;
  String _error = '';
  String _info = '';

  @override
  void initState() {
    super.initState();
    _emailController = TextEditingController(text: widget.initialEmail);
  }

  @override
  void dispose() {
    _emailController.dispose();
    _otpController.dispose();
    _passwordController.dispose();
    _confirmPasswordController.dispose();
    super.dispose();
  }

  String? _validateEmail(String? value) {
    final email = value?.trim() ?? '';
    if (email.isEmpty) return 'Email is required';
    if (!RegExp(r'^[^@]+@[^@]+\.[^@]+').hasMatch(email)) {
      return 'Enter a valid email address';
    }
    return null;
  }

  String? _validateOtp(String? value) {
    final code = value?.trim() ?? '';
    if (!RegExp(r'^\d{6}$').hasMatch(code)) {
      return 'Enter the 6-digit verification code';
    }
    return null;
  }

  String? _validatePassword(String? value) {
    if (value == null || value.isEmpty) return 'Password is required';
    if (value.length < 6) return 'Password must be at least 6 characters';
    return null;
  }

  String? _validateConfirmPassword(String? value) {
    if (value == null || value.isEmpty) return 'Please confirm your password';
    if (value != _passwordController.text) return 'Passwords do not match';
    return null;
  }

  Future<void> _sendOtp() async {
    if (!_emailFormKey.currentState!.validate()) return;

    setState(() {
      _busy = true;
      _error = '';
      _info = '';
    });

    try {
      final message = await sendForgotPasswordOtp(_emailController.text.trim());
      if (!mounted) return;
      setState(() {
        _isResetStep = true;
        _info = message;
      });
    } on ApiException catch (error) {
      if (!mounted) return;
      setState(() => _error = error.message);
    } catch (_) {
      if (!mounted) return;
      setState(() => _error = 'Failed to send verification code.');
    } finally {
      if (mounted) {
        setState(() => _busy = false);
      }
    }
  }

  Future<void> _resendOtp() async {
    setState(() {
      _busy = true;
      _error = '';
      _info = '';
    });

    try {
      final message = await sendForgotPasswordOtp(_emailController.text.trim());
      if (!mounted) return;
      setState(() => _info = message);
    } on ApiException catch (error) {
      if (!mounted) return;
      setState(() => _error = error.message);
    } catch (_) {
      if (!mounted) return;
      setState(() => _error = 'Failed to resend verification code.');
    } finally {
      if (mounted) {
        setState(() => _busy = false);
      }
    }
  }

  Future<void> _resetPassword() async {
    if (!_resetFormKey.currentState!.validate()) return;

    setState(() {
      _busy = true;
      _error = '';
      _info = '';
    });

    try {
      final message = await resetPasswordWithOtp(
        email: _emailController.text.trim(),
        otp: _otpController.text.trim(),
        password: _passwordController.text,
      );
      if (!mounted) return;
      setState(() {
        _resetComplete = true;
        _info = message;
      });
    } on ApiException catch (error) {
      if (!mounted) return;
      setState(() => _error = error.message);
    } catch (_) {
      if (!mounted) return;
      setState(() => _error = 'Failed to reset password.');
    } finally {
      if (mounted) {
        setState(() => _busy = false);
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    return AlertDialog(
      title: const Text('Forgot password'),
      content: SingleChildScrollView(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              _isResetStep
                  ? 'Enter the code from your email and choose a new password.'
                  : "Enter your email and we'll send you a one-time verification code.",
              style: TextStyle(color: livePalette.textMuted, height: 1.4),
            ),
            if (_info.isNotEmpty) ...[
              const SizedBox(height: 12),
              Text(_info, style: TextStyle(color: livePalette.primary)),
            ],
            if (_error.isNotEmpty) ...[
              const SizedBox(height: 12),
              Text(_error, style: TextStyle(color: livePalette.error)),
            ],
            const SizedBox(height: 16),
            if (!_isResetStep)
              Form(
                key: _emailFormKey,
                child: TextFormField(
                  controller: _emailController,
                  decoration: const InputDecoration(
                    labelText: 'Email',
                    prefixIcon: Icon(Icons.email),
                  ),
                  keyboardType: TextInputType.emailAddress,
                  validator: _validateEmail,
                  enabled: !_busy,
                ),
              )
            else
              Form(
                key: _resetFormKey,
                child: Column(
                  children: [
                    TextFormField(
                      controller: _emailController,
                      decoration: const InputDecoration(
                        labelText: 'Email',
                        prefixIcon: Icon(Icons.email),
                      ),
                      enabled: false,
                    ),
                    const SizedBox(height: 12),
                    TextFormField(
                      controller: _otpController,
                      decoration: const InputDecoration(
                        labelText: 'Verification code',
                        prefixIcon: Icon(Icons.pin_outlined),
                      ),
                      keyboardType: TextInputType.number,
                      maxLength: 6,
                      validator: _validateOtp,
                      enabled: !_busy && !_resetComplete,
                    ),
                    const SizedBox(height: 12),
                    TextFormField(
                      controller: _passwordController,
                      decoration: const InputDecoration(
                        labelText: 'New password',
                        prefixIcon: Icon(Icons.lock),
                      ),
                      obscureText: true,
                      validator: _validatePassword,
                      enabled: !_busy && !_resetComplete,
                    ),
                    const SizedBox(height: 12),
                    TextFormField(
                      controller: _confirmPasswordController,
                      decoration: const InputDecoration(
                        labelText: 'Confirm password',
                        prefixIcon: Icon(Icons.lock_outline),
                      ),
                      obscureText: true,
                      validator: _validateConfirmPassword,
                      enabled: !_busy && !_resetComplete,
                    ),
                    if (!_resetComplete) ...[
                      const SizedBox(height: 8),
                      Align(
                        alignment: Alignment.centerLeft,
                        child: TextButton(
                          onPressed: _busy ? null : _resendOtp,
                          child: const Text('Resend code'),
                        ),
                      ),
                    ],
                  ],
                ),
              ),
          ],
        ),
      ),
      actions: [
        if (_isResetStep && !_resetComplete)
          TextButton(
            onPressed: _busy
                ? null
                : () {
                    setState(() {
                      _isResetStep = false;
                      _error = '';
                      _info = '';
                    });
                  },
            child: const Text('Back'),
          ),
        TextButton(
          onPressed: () => Navigator.pop(context),
          child: Text(_resetComplete ? 'Close' : 'Cancel'),
        ),
        if (!_resetComplete)
          ElevatedButton(
            onPressed: _busy
                ? null
                : (_isResetStep ? _resetPassword : _sendOtp),
            child: Text(
              _busy
                  ? (_isResetStep ? 'Updating…' : 'Sending…')
                  : (_isResetStep ? 'Reset password' : 'Send code'),
            ),
          ),
      ],
    );
  }
}
