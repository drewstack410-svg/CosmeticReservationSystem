import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:flutter/material.dart';

import '../api/appointments_api.dart';
import '../api/notifications_api.dart';
import '../screens/appointment_detail_page.dart';
import '../screens/chat_page.dart';
import '../theme/app_palette.dart';

class NotificationBell extends StatefulWidget {
  const NotificationBell({
    super.key,
    required this.userUid,
  });

  final String userUid;

  @override
  State<NotificationBell> createState() => _NotificationBellState();
}

class _NotificationBellState extends State<NotificationBell> {
  Future<void> _markAllRead() async {
    try {
      await markAllNotificationsRead();
    } catch (error) {
      debugPrint('Failed to mark notifications read: $error');
    }
  }

  Future<void> _markRead(String id) async {
    try {
      await markNotificationRead(id);
    } catch (error) {
      debugPrint('Failed to mark notification read: $error');
    }
  }

  String _formatTime(dynamic value) {
    if (value == null) return '';
    DateTime? date;
    if (value is Timestamp) {
      date = value.toDate();
    } else {
      date = DateTime.tryParse(value.toString());
    }
    if (date == null) return '';

    final hour = date.hour % 12 == 0 ? 12 : date.hour % 12;
    final minute = date.minute.toString().padLeft(2, '0');
    final period = date.hour >= 12 ? 'PM' : 'AM';
    const months = [
      'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
      'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
    ];
    return '${months[date.month - 1]} ${date.day}, $hour:$minute $period';
  }

  Future<void> _openAppointmentDetail(
    BuildContext context,
    String appointmentId,
  ) async {
    try {
      final appointment = await fetchAppointment(appointmentId);

      if (!context.mounted || appointment == null) {
        if (context.mounted) {
          ScaffoldMessenger.of(context).showSnackBar(
            SnackBar(
              content: const Text('Appointment no longer available.'),
              backgroundColor: livePalette.warning,
            ),
          );
        }
        return;
      }

      await AppointmentDetailPage.open(
        context,
        data: appointment,
        appointmentId: appointment['id']?.toString() ?? appointmentId,
      );
    } catch (error) {
      debugPrint('Failed to open appointment detail: $error');
      if (context.mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: const Text('Unable to open appointment details.'),
            backgroundColor: livePalette.error,
          ),
        );
      }
    }
  }

  void _openNotificationsSheet(
    BuildContext parentContext,
    List<QueryDocumentSnapshot<Map<String, dynamic>>> docs,
  ) {
    showModalBottomSheet<void>(
      context: parentContext,
      isScrollControlled: true,
      backgroundColor: livePalette.paper,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(16)),
      ),
      builder: (sheetContext) {
        final unreadCount = docs.where((doc) => doc.data()['read'] != true).length;

        return SafeArea(
          child: Padding(
            padding: const EdgeInsets.fromLTRB(16, 12, 16, 16),
            child: Column(
              mainAxisSize: MainAxisSize.min,
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                Row(
                  children: [
                    Expanded(
                      child: Text(
                        'Notifications',
                        style: TextStyle(
                          fontSize: 18,
                          fontWeight: FontWeight.w700,
                          color: livePalette.text,
                        ),
                      ),
                    ),
                    if (unreadCount > 0)
                      TextButton(
                        onPressed: () async {
                          await _markAllRead();
                          if (sheetContext.mounted) {
                            Navigator.pop(sheetContext);
                          }
                        },
                        child: const Text('Mark all read'),
                      ),
                  ],
                ),
                Divider(color: livePalette.border),
                if (docs.isEmpty)
                  Padding(
                    padding: const EdgeInsets.symmetric(vertical: 28),
                    child: Text(
                      'No notifications yet.',
                      textAlign: TextAlign.center,
                      style: TextStyle(color: livePalette.textMuted),
                    ),
                  )
                else
                  Flexible(
                    child: ListView.separated(
                      shrinkWrap: true,
                      itemCount: docs.length.clamp(0, 12),
                      separatorBuilder: (_, __) => Divider(
                        height: 1,
                        color: livePalette.border,
                      ),
                      itemBuilder: (context, index) {
                        final doc = docs[index];
                        final data = doc.data();
                        final read = data['read'] == true;

                        return ListTile(
                          contentPadding: EdgeInsets.zero,
                          tileColor: read
                              ? null
                              : livePalette.primary.withValues(alpha: 0.06),
                          title: Text(
                            data['title']?.toString() ?? 'Notification',
                            style: TextStyle(
                              fontWeight: read ? FontWeight.w500 : FontWeight.w700,
                              color: livePalette.text,
                            ),
                          ),
                          subtitle: Padding(
                            padding: const EdgeInsets.only(top: 6),
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  data['body']?.toString() ?? '',
                                  style: TextStyle(
                                    fontSize: 12,
                                    height: 1.45,
                                    color: livePalette.textMuted,
                                  ),
                                ),
                                const SizedBox(height: 6),
                                Text(
                                  _formatTime(data['createdAt']),
                                  style: TextStyle(
                                    fontSize: 11,
                                    color: livePalette.textMuted,
                                  ),
                                ),
                              ],
                            ),
                          ),
                          onTap: () async {
                            if (!read) {
                              await _markRead(doc.id);
                            }

                            final type = data['type']?.toString() ?? '';
                            final threadId = data['threadId']?.toString().trim() ?? '';
                            final appointmentId =
                                data['appointmentId']?.toString().trim() ?? '';

                            if (!sheetContext.mounted) return;
                            Navigator.pop(sheetContext);

                            if (!parentContext.mounted) return;

                            if (type == 'chat_message' || threadId.isNotEmpty) {
                              await ChatPage.open(
                                parentContext,
                                userUid: widget.userUid,
                              );
                              return;
                            }

                            if (appointmentId.isEmpty) return;
                            await _openAppointmentDetail(parentContext, appointmentId);
                          },
                        );
                      },
                    ),
                  ),
              ],
            ),
          ),
        );
      },
    );
  }

  @override
  Widget build(BuildContext context) {
    final stream = FirebaseFirestore.instance
        .collection('notifications')
        .where('audience', isEqualTo: 'customer')
        .where('userId', isEqualTo: widget.userUid)
        .snapshots();

    return StreamBuilder<QuerySnapshot<Map<String, dynamic>>>(
      stream: stream,
      builder: (context, snapshot) {
        final docs = [...?snapshot.data?.docs];
        docs.sort((a, b) {
          final aAt = a.data()['createdAt'];
          final bAt = b.data()['createdAt'];
          if (aAt is Timestamp && bAt is Timestamp) {
            return bAt.compareTo(aAt);
          }
          return 0;
        });

        final unreadCount = docs.where((doc) => doc.data()['read'] != true).length;

        return Padding(
          padding: const EdgeInsets.only(right: 4),
          child: IconButton(
            tooltip: 'Notifications',
            onPressed: () => _openNotificationsSheet(context, docs),
            icon: Badge(
              isLabelVisible: unreadCount > 0,
              label: Text('$unreadCount'),
              child: Icon(
                Icons.notifications_none_outlined,
                color: livePalette.navbarText,
              ),
            ),
          ),
        );
      },
    );
  }
}
