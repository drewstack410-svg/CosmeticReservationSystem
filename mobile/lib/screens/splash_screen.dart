import 'dart:async';

import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:firebase_auth/firebase_auth.dart';
import 'package:flutter/material.dart';
import 'package:flutter_native_splash/flutter_native_splash.dart';
import 'package:shared_preferences/shared_preferences.dart';

import '../theme/app_palette.dart';
import '../widgets/brand_logo.dart';
import '../services/push_notifications.dart';
import 'dashboard.dart';

class SplashScreen extends StatefulWidget {
  const SplashScreen({super.key});

  @override
  State<SplashScreen> createState() => _SplashScreenState();
}

class _SplashScreenState extends State<SplashScreen> {
  @override
  void initState() {
    super.initState();
    WidgetsBinding.instance.addPostFrameCallback((_) {
      FlutterNativeSplash.remove();
    });
    _bootstrap();
  }

  /// Firebase restores the saved session after startup. Reading
  /// [FirebaseAuth.currentUser] immediately can still be null, which was
  /// sending a signed-in customer back to the login screen.
  Future<User?> _restoredUser() async {
    final ready = FirebaseAuth.instance.currentUser;
    if (ready != null) return ready;

    try {
      return await FirebaseAuth.instance
          .authStateChanges()
          .firstWhere((user) => user != null)
          .timeout(const Duration(seconds: 3));
    } on TimeoutException {
      return FirebaseAuth.instance.currentUser;
    }
  }

  Future<void> _openDashboard(String uid) async {
    final prefs = await SharedPreferences.getInstance();
    await prefs.setBool('is_logged_in', true);
    await prefs.setString('user_uid', uid);

    try {
      await PushNotifications.start();
    } catch (error) {
      debugPrint('Push notifications skipped: $error');
    }

    if (!mounted) return;
    Navigator.pushReplacement(
      context,
      MaterialPageRoute(
        builder: (context) => DashboardPage(userUid: uid),
      ),
    );
  }

  Future<void> _bootstrap() async {
    try {
      final authUser = await _restoredUser();

      if (authUser != null) {
        var profileExists = true;
        try {
          final doc = await FirebaseFirestore.instance
              .collection('users')
              .doc(authUser.uid)
              .get();
          profileExists = doc.exists;
        } catch (error) {
          debugPrint('Profile check skipped: $error');
        }

        if (!mounted) return;

        if (profileExists) {
          await _openDashboard(authUser.uid);
          return;
        }

        await FirebaseAuth.instance.signOut();
      }

      final prefs = await SharedPreferences.getInstance();
      await prefs.remove('is_logged_in');
      await prefs.remove('user_uid');

      if (!mounted) return;
      Navigator.pushReplacementNamed(context, '/login');
    } catch (e) {
      debugPrint('Error checking login status: $e');
      final fallback = FirebaseAuth.instance.currentUser;
      if (fallback != null && mounted) {
        await _openDashboard(fallback.uid);
        return;
      }
      if (mounted) {
        Navigator.pushReplacementNamed(context, '/login');
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: livePalette.background,
      body: Center(
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            const BrandLogo(height: 160, showWordmark: true),
            const SizedBox(height: 32),
            SizedBox(
              width: 28,
              height: 28,
              child: CircularProgressIndicator(
                strokeWidth: 2.5,
                color: livePalette.primary,
              ),
            ),
          ],
        ),
      ),
    );
  }
}
