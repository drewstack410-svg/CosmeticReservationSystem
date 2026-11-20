import 'package:firebase_core/firebase_core.dart';
import 'package:firebase_messaging/firebase_messaging.dart';
import 'package:flutter/material.dart';
import 'package:flutter_native_splash/flutter_native_splash.dart';
import 'package:provider/provider.dart';

import 'firebase_options.dart';
import 'providers/theme_provider.dart';
import 'screens/login.dart';
import 'screens/signup.dart';
import 'screens/splash_screen.dart';
import 'services/push_notifications.dart';
import 'theme/theme.dart';

Future<void> main() async {
  final widgetsBinding = WidgetsFlutterBinding.ensureInitialized();
  FlutterNativeSplash.preserve(widgetsBinding: widgetsBinding);

  FlutterError.onError = (details) {
    FlutterError.presentError(details);
    debugPrint(details.exceptionAsString());
  };

  Object? startupError;
  try {
    if (Firebase.apps.isEmpty) {
      await Firebase.initializeApp(
        options: DefaultFirebaseOptions.currentPlatform,
      );
    }
    FirebaseMessaging.onBackgroundMessage(firebaseMessagingBackgroundHandler);
  } catch (error) {
    startupError = error;
  }

  final themeProvider = ThemeProvider();
  await themeProvider.loadTheme();

  runApp(
    ChangeNotifierProvider.value(
      value: themeProvider,
      child: PoseApp(startupError: startupError),
    ),
  );
}

class PoseApp extends StatelessWidget {
  const PoseApp({super.key, this.startupError});

  final Object? startupError;

  @override
  Widget build(BuildContext context) {
    return Consumer<ThemeProvider>(
      builder: (context, themeProvider, _) {
        return MaterialApp(
          title: 'Cosmetic Reservation System',
          navigatorKey: appNavigatorKey,
          debugShowCheckedModeBanner: false,
          theme: themeProvider.themeData,
          home: _buildHome(),
          routes: {
            '/login': (context) => LoginPage(),
            '/signup': (context) => const SignUpPage(),
          },
        );
      },
    );
  }

  Widget _buildHome() {
    if (startupError != null) {
      return Scaffold(
        body: SafeArea(
          child: Padding(
            padding: const EdgeInsets.all(24),
            child: Column(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                Icon(Icons.error_outline, size: 48, color: livePalette.error),
                const SizedBox(height: 16),
                Text(
                  'Unable to start the app',
                  textAlign: TextAlign.center,
                  style: TextStyle(
                    fontSize: 20,
                    fontWeight: FontWeight.w600,
                    color: livePalette.text,
                  ),
                ),
                const SizedBox(height: 12),
                Text(
                  '$startupError',
                  textAlign: TextAlign.center,
                  style: TextStyle(color: livePalette.textMuted),
                ),
              ],
            ),
          ),
        ),
      );
    }
    return const SplashScreen();
  }
}
