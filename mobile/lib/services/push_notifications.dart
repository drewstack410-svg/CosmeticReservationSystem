import 'dart:convert';
import 'dart:io' show Platform;

import 'package:firebase_auth/firebase_auth.dart';
import 'package:firebase_core/firebase_core.dart';
import 'package:firebase_messaging/firebase_messaging.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter/material.dart';
import 'package:flutter_local_notifications/flutter_local_notifications.dart';

import '../api/appointments_api.dart';
import '../api/fcm_api.dart';
import '../config/api_client.dart';
import '../firebase_options.dart';
import '../screens/appointment_detail_page.dart';
import '../screens/chat_page.dart';
import '../theme/app_palette.dart';

final GlobalKey<NavigatorState> appNavigatorKey = GlobalKey<NavigatorState>();

const String _androidChannelId = 'pose_notifications';
const String _androidChannelName = 'Clinic notifications';

@pragma('vm:entry-point')
Future<void> firebaseMessagingBackgroundHandler(RemoteMessage message) async {
  if (Firebase.apps.isEmpty) {
    await Firebase.initializeApp(
      options: DefaultFirebaseOptions.currentPlatform,
    );
  }
}

class PushNotifications {
  PushNotifications._();

  static final FlutterLocalNotificationsPlugin _local =
      FlutterLocalNotificationsPlugin();

  static bool _started = false;
  static bool _localReady = false;
  static Map<String, String>? _pending;

  static Map<String, String> _asStringMap(Map<String, dynamic>? data) {
    if (data == null || data.isEmpty) return {};
    return data.map((key, value) => MapEntry(key, value?.toString() ?? ''));
  }

  static Future<void> _ensureLocalNotifications() async {
    if (_localReady) return;

    const androidInit = AndroidInitializationSettings('@mipmap/ic_launcher');
    const iosInit = DarwinInitializationSettings(
      requestAlertPermission: true,
      requestBadgePermission: true,
      requestSoundPermission: true,
    );

    await _local.initialize(
      const InitializationSettings(android: androidInit, iOS: iosInit),
      onDidReceiveNotificationResponse: (response) {
        final payload = response.payload;
        if (payload == null || payload.isEmpty) return;
        try {
          final decoded = jsonDecode(payload);
          if (decoded is Map) {
            openPayload(
              decoded.map((key, value) => MapEntry('$key', value?.toString() ?? '')),
            );
          }
        } catch (error) {
          debugPrint('Failed to open local notification payload: $error');
        }
      },
    );

    final androidPlugin = _local.resolvePlatformSpecificImplementation<
        AndroidFlutterLocalNotificationsPlugin>();
    await androidPlugin?.createNotificationChannel(
      const AndroidNotificationChannel(
        _androidChannelId,
        _androidChannelName,
        description: 'Appointment and message alerts',
        importance: Importance.high,
      ),
    );
    await androidPlugin?.requestNotificationsPermission();

    _localReady = true;
  }

  static Future<void> _showLocal(RemoteMessage message) async {
    await _ensureLocalNotifications();

    final notification = message.notification;
    final title = notification?.title?.trim().isNotEmpty == true
        ? notification!.title!
        : (message.data['title']?.toString() ?? 'Cosmetic Reservation System');
    final body = notification?.body?.trim().isNotEmpty == true
        ? notification!.body!
        : (message.data['body']?.toString() ?? 'You have a new notification');

    await _local.show(
      message.hashCode,
      title,
      body,
      NotificationDetails(
        android: AndroidNotificationDetails(
          _androidChannelId,
          _androidChannelName,
          channelDescription: 'Appointment and message alerts',
          importance: Importance.high,
          priority: Priority.high,
          icon: '@mipmap/ic_launcher',
        ),
        iOS: const DarwinNotificationDetails(
          presentAlert: true,
          presentBadge: true,
          presentSound: true,
        ),
      ),
      payload: jsonEncode(message.data),
    );
  }

  static Future<void> start() async {
    if (_started) {
      await _registerToken();
      return;
    }
    _started = true;

    await _ensureLocalNotifications();

    final messaging = FirebaseMessaging.instance;
    await messaging.requestPermission(
      alert: true,
      badge: true,
      sound: true,
      provisional: false,
    );
    await messaging.setForegroundNotificationPresentationOptions(
      alert: true,
      badge: true,
      sound: true,
    );

    FirebaseMessaging.onMessage.listen((message) {
      // Keep the in-app bell (Firestore) for history; also show a system tray alert.
      _showLocal(message);
    });

    FirebaseMessaging.onMessageOpenedApp.listen((message) {
      openPayload(_asStringMap(message.data));
    });

    final initial = await messaging.getInitialMessage();
    if (initial != null) {
      _pending = _asStringMap(initial.data);
    }

    final launch = await _local.getNotificationAppLaunchDetails();
    if (launch?.didNotificationLaunchApp == true) {
      final payload = launch!.notificationResponse?.payload;
      if (payload != null && payload.isNotEmpty) {
        try {
          final decoded = jsonDecode(payload);
          if (decoded is Map) {
            _pending = decoded.map(
              (key, value) => MapEntry('$key', value?.toString() ?? ''),
            );
          }
        } catch (_) {}
      }
    }

    messaging.onTokenRefresh.listen((token) async {
      try {
        await registerFcmToken(token);
      } catch (error) {
        debugPrint('Failed to refresh FCM token: $error');
      }
    });

    await _registerToken();
  }

  static Future<String?> _resolveToken() async {
    final messaging = FirebaseMessaging.instance;

    if (!kIsWeb && Platform.isIOS) {
      for (var attempt = 0; attempt < 5; attempt += 1) {
        final apns = await messaging.getAPNSToken();
        if (apns != null && apns.isNotEmpty) break;
        await Future<void>.delayed(const Duration(milliseconds: 400));
      }
    }

    return messaging.getToken();
  }

  static Future<void> _registerToken() async {
    if (FirebaseAuth.instance.currentUser == null) return;

    try {
      final token = await _resolveToken();
      if (token == null || token.isEmpty) {
        debugPrint('FCM token unavailable yet');
        return;
      }
      await registerFcmToken(token);
      debugPrint('FCM token registered');
    } on ApiException catch (error) {
      debugPrint('Failed to register FCM token: ${error.message}');
    } catch (error) {
      debugPrint('Failed to register FCM token: $error');
    }
  }

  static Future<void> stop() async {
    try {
      final token = await FirebaseMessaging.instance.getToken();
      if (token != null && token.isNotEmpty) {
        await unregisterFcmToken(token);
      }
    } catch (error) {
      debugPrint('Failed to unregister FCM token: $error');
    }
  }

  static Future<void> consumePending() async {
    final pending = _pending;
    if (pending == null || pending.isEmpty) return;
    _pending = null;
    await openPayload(pending);
  }

  static Future<void> openPayload(Map<String, String> data) async {
    if (data.isEmpty) return;

    final context = appNavigatorKey.currentContext;
    final uid = FirebaseAuth.instance.currentUser?.uid;
    if (context == null || !context.mounted || uid == null) {
      _pending = data;
      return;
    }

    final threadId = data['threadId']?.trim() ?? '';
    final type = data['type']?.trim() ?? '';
    final appointmentId = data['appointmentId']?.trim() ?? '';

    if (type == 'chat_message' || threadId.isNotEmpty) {
      await ChatPage.open(context, userUid: uid);
      return;
    }

    if (type == 'service_promo') {
      final title = data['title']?.trim() ?? 'New clinic promo';
      final body = data['body']?.trim() ?? 'Open Book to see the offer.';
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text('$title — $body'),
          duration: const Duration(seconds: 6),
        ),
      );
      return;
    }

    if (appointmentId.isEmpty) return;

    try {
      final appointment = await fetchAppointment(appointmentId);

      if (!context.mounted) return;
      if (appointment == null) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: const Text('Appointment no longer available.'),
            backgroundColor: livePalette.warning,
          ),
        );
        return;
      }

      await AppointmentDetailPage.open(
        context,
        data: appointment,
        appointmentId: appointment['id']?.toString() ?? appointmentId,
      );
    } catch (error) {
      debugPrint('Failed to open appointment from push: $error');
    }
  }
}
