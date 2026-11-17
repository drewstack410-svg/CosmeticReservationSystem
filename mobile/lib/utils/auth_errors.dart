import 'package:firebase_auth/firebase_auth.dart';

const _messages = {
  'invalid-credential': 'Invalid email or password.',
  'user-not-found': 'No account found with this email.',
  'wrong-password': 'Incorrect password.',
  'email-already-in-use': 'An account with this email already exists.',
  'invalid-email': 'Please enter a valid email address.',
  'weak-password': 'Password must be at least 6 characters.',
  'too-many-requests': 'Too many attempts. Please try again later.',
  'user-disabled': 'This account has been disabled.',
  'network-request-failed': 'Network error. Please check your connection.',
};

String authErrorMessage(Object error) {
  if (error is FirebaseAuthException) {
    return _messages[error.code] ?? error.message ?? 'Authentication failed.';
  }
  return 'Authentication failed.';
}
