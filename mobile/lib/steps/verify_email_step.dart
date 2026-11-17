import 'package:flutter/material.dart';

import '../theme/app_palette.dart';

class VerifyEmailStep extends StatelessWidget {
  const VerifyEmailStep({
    required this.formKey,
    required this.email,
    required this.otpController,
    required this.info,
    required this.sending,
    required this.onResend,
    super.key,
  });

  final GlobalKey<FormState> formKey;
  final String email;
  final TextEditingController otpController;
  final String? info;
  final bool sending;
  final VoidCallback onResend;

  String? _validateOtp(String? value) {
    final code = value?.trim() ?? '';
    if (code.isEmpty) return 'Enter the 6-digit verification code';
    if (!RegExp(r'^\d{6}$').hasMatch(code)) {
      return 'Enter the 6-digit verification code';
    }
    return null;
  }

  @override
  Widget build(BuildContext context) {
    return Form(
      key: formKey,
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            email.isEmpty
                ? 'Enter the 6-digit code we sent to your email.'
                : 'Enter the 6-digit code we sent to $email.',
            style: TextStyle(
              color: livePalette.textMuted,
              height: 1.4,
            ),
          ),
          const SizedBox(height: 16),
          TextFormField(
            controller: otpController,
            decoration: const InputDecoration(
              labelText: 'Verification code',
              prefixIcon: Icon(Icons.pin_outlined),
            ),
            keyboardType: TextInputType.number,
            maxLength: 6,
            validator: _validateOtp,
            textInputAction: TextInputAction.done,
          ),
          if (info != null && info!.isNotEmpty) ...[
            const SizedBox(height: 8),
            Text(
              info!,
              style: TextStyle(color: livePalette.textMuted, fontSize: 13),
            ),
          ],
          const SizedBox(height: 8),
          Wrap(
            crossAxisAlignment: WrapCrossAlignment.center,
            children: [
              Text(
                "Didn't get a code? ",
                style: TextStyle(color: livePalette.textMuted),
              ),
              TextButton(
                onPressed: sending ? null : onResend,
                child: Text(sending ? 'Sending…' : 'Resend code'),
              ),
            ],
          ),
        ],
      ),
    );
  }
}
