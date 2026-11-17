import 'dart:io';

import 'package:firebase_auth/firebase_auth.dart';
import 'package:flutter/material.dart';
import 'package:flutter_exif_rotation/flutter_exif_rotation.dart';
import 'package:image_picker/image_picker.dart';
import 'package:shared_preferences/shared_preferences.dart';

import '../api/appointments_api.dart';
import '../api/users_api.dart';
import '../config/api_client.dart';
import '../screens/appointment_detail_page.dart';
import '../screens/edit_profile_page.dart';
import '../screens/send_feedback_page.dart';
import '../services/push_notifications.dart';
import '../theme/app_palette.dart';
import '../utils/user_photo_upload.dart';
import '../widgets/customer_profile_panel.dart';
import '../widgets/skeletons/skeletons.dart';

class AccountPage extends StatefulWidget {
  final String userUid;

  const AccountPage({super.key, required this.userUid});

  @override
  State<AccountPage> createState() => _AccountPageState();
}

class _AccountPageState extends State<AccountPage> {
  Map<String, dynamic>? userData;
  List<Map<String, dynamic>> _appointments = [];
  bool isLoading = true;
  bool _appointmentsLoading = true;
  bool _isUploadingPhoto = false;
  bool _savingRemarks = false;
  String? errorMessage;

  @override
  void initState() {
    super.initState();
    fetchUserData();
  }

  Future<void> fetchUserData() async {
    setState(() {
      isLoading = true;
      _appointmentsLoading = true;
      errorMessage = null;
    });

    try {
      final results = await Future.wait<Object?>([
        fetchUser(widget.userUid),
        fetchAppointments(),
      ]);
      if (!mounted) return;

      final user = results[0] as Map<String, dynamic>?;
      final appointments = List<Map<String, dynamic>>.from(
        results[1] as List,
      );
      appointments.sort((a, b) {
        final aDate = a['date']?.toString() ?? '';
        final bDate = b['date']?.toString() ?? '';
        return bDate.compareTo(aDate);
      });

      setState(() {
        userData = user;
        _appointments = appointments;
        isLoading = false;
        _appointmentsLoading = false;
      });
    } on ApiException catch (e) {
      if (!mounted) return;
      setState(() {
        userData = null;
        _appointments = [];
        isLoading = false;
        _appointmentsLoading = false;
        errorMessage = e.message;
      });
    } catch (e) {
      if (!mounted) return;
      setState(() {
        userData = null;
        _appointments = [];
        isLoading = false;
        _appointmentsLoading = false;
        errorMessage = 'Failed to load profile.';
      });
    }
  }

  Future<void> _editClientRemarks() async {
    if (userData == null || _savingRemarks) return;
    final controller = TextEditingController(
      text: userData!['clientRemarks']?.toString() ?? '',
    );

    final saved = await showDialog<bool>(
      context: context,
      builder: (context) => AlertDialog(
        title: const Text('Client remarks'),
        content: TextField(
          controller: controller,
          maxLines: 5,
          decoration: const InputDecoration(
            hintText: 'Notes for your clinic record…',
            border: OutlineInputBorder(),
          ),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context, false),
            child: const Text('Cancel'),
          ),
          FilledButton(
            onPressed: () => Navigator.pop(context, true),
            child: const Text('Save'),
          ),
        ],
      ),
    );

    if (saved != true || !mounted) {
      controller.dispose();
      return;
    }

    setState(() => _savingRemarks = true);
    try {
      final updated = await updateUser(widget.userUid, {
        'clientRemarks': controller.text.trim(),
      });
      if (!mounted) return;
      setState(() {
        userData = {
          ...?userData,
          ...updated,
        };
        _savingRemarks = false;
      });
    } on ApiException catch (e) {
      if (!mounted) return;
      setState(() => _savingRemarks = false);
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(content: Text(e.message), backgroundColor: livePalette.error),
      );
    } catch (_) {
      if (!mounted) return;
      setState(() => _savingRemarks = false);
      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: const Text('Could not save remarks.'),
          backgroundColor: livePalette.error,
        ),
      );
    } finally {
      controller.dispose();
    }
  }

  void _openAppointment(Map<String, dynamic> appointment) {
    AppointmentDetailPage.open(
      context,
      data: appointment,
      appointmentId: appointment['id']?.toString(),
    );
  }

  Future<void> _openEditProfile() async {
    if (userData == null) return;

    final updated = await Navigator.push<bool>(
      context,
      MaterialPageRoute(
        builder: (context) => EditProfilePage(
          userUid: widget.userUid,
          initialData: userData!,
        ),
      ),
    );

    if (updated == true) {
      await fetchUserData();
    }
  }

  Future<ImageSource?> _pickPhotoSource() {
    return showModalBottomSheet<ImageSource>(
      context: context,
      builder: (context) => SafeArea(
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            ListTile(
              leading: const Icon(Icons.photo_library_outlined),
              title: const Text('Choose from gallery'),
              onTap: () => Navigator.pop(context, ImageSource.gallery),
            ),
            ListTile(
              leading: const Icon(Icons.photo_camera_outlined),
              title: const Text('Take photo'),
              onTap: () => Navigator.pop(context, ImageSource.camera),
            ),
          ],
        ),
      ),
    );
  }

  Future<void> _changeProfilePhoto() async {
    if (_isUploadingPhoto) return;

    final source = await _pickPhotoSource();
    if (source == null) return;

    try {
      final image = await ImagePicker().pickImage(
        source: source,
        maxWidth: 1024,
        imageQuality: 85,
      );
      if (image == null) return;

      setState(() => _isUploadingPhoto = true);

      final rotatedImage =
          await FlutterExifRotation.rotateImage(path: image.path);
      final bytes = await File(rotatedImage.path).readAsBytes();

      final photoUrl = await uploadUserPhoto(
        userId: widget.userUid,
        bytes: bytes,
        filePath: image.path,
      );

      await updateUser(widget.userUid, {'photoURL': photoUrl});

      if (!mounted) return;

      setState(() {
        userData = {...?userData, 'photoURL': photoUrl};
        _isUploadingPhoto = false;
      });

      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Profile photo updated')),
      );
    } catch (e) {
      if (!mounted) return;

      setState(() => _isUploadingPhoto = false);

      final message = e is Exception
          ? e.toString().replaceFirst('Exception: ', '')
          : 'Failed to upload photo.';

      ScaffoldMessenger.of(context).showSnackBar(
        SnackBar(
          content: Text(message),
          backgroundColor: livePalette.error,
        ),
      );
    }
  }

  Future<void> _handleLogout() async {
    try {
      await PushNotifications.stop();
      await FirebaseAuth.instance.signOut();

      final prefs = await SharedPreferences.getInstance();
      await prefs.remove('is_logged_in');
      await prefs.remove('user_uid');

      if (!mounted) return;

      Navigator.pushNamedAndRemoveUntil(
        context,
        '/login',
        (route) => false,
      );
    } catch (e) {
      debugPrint('Error during logout: $e');
      if (mounted) {
        Navigator.pushNamedAndRemoveUntil(
          context,
          '/login',
          (route) => false,
        );
      }
    }
  }

  @override
  Widget build(BuildContext context) {
    if (isLoading) {
      return const ProfileSkeleton();
    }

    if (errorMessage != null) {
      return Center(
        child: Padding(
          padding: const EdgeInsets.all(24),
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Icon(Icons.error_outline, size: 40, color: livePalette.textMuted),
              const SizedBox(height: 12),
              Text(
                errorMessage!,
                textAlign: TextAlign.center,
                style: TextStyle(color: livePalette.textMuted),
              ),
              const SizedBox(height: 16),
              OutlinedButton(
                onPressed: fetchUserData,
                child: const Text('Retry'),
              ),
            ],
          ),
        ),
      );
    }

    if (userData == null) {
      return Center(
        child: Text(
          'Profile not found.',
          style: TextStyle(color: livePalette.textMuted),
        ),
      );
    }

    final bottomInset = MediaQuery.viewPaddingOf(context).bottom;

    return RefreshIndicator(
      color: livePalette.primary,
      onRefresh: fetchUserData,
      child: ListView(
        padding: EdgeInsets.only(bottom: 16 + bottomInset),
        physics: const AlwaysScrollableScrollPhysics(),
        children: [
          CustomerProfilePanel(
            customer: userData!,
            onPhotoTap: _changeProfilePhoto,
            isUploadingPhoto: _isUploadingPhoto,
            appointments: _appointments,
            appointmentsLoading: _appointmentsLoading,
            onAppointmentTap: _openAppointment,
            onEditClientRemarks: _savingRemarks ? null : _editClientRemarks,
          ),
          Divider(color: livePalette.border, height: 1),
          _ProfileActionTile(
            icon: Icons.edit_outlined,
            label: 'Edit profile',
            onTap: _openEditProfile,
          ),
          Divider(color: livePalette.border, height: 1),
          _ProfileActionTile(
            icon: Icons.rate_review_outlined,
            label: 'Send feedback',
            onTap: () {
              Navigator.push(
                context,
                MaterialPageRoute(
                  builder: (context) => SendFeedbackPage(
                    userUid: widget.userUid,
                    userEmail: userData!['email']?.toString() ?? '',
                  ),
                ),
              );
            },
          ),
          Divider(color: livePalette.border, height: 1),
          _ProfileActionTile(
            icon: Icons.logout,
            label: 'Log out',
            labelColor: livePalette.error,
            onTap: _handleLogout,
          ),
        ],
      ),
    );
  }
}

class _ProfileActionTile extends StatelessWidget {
  const _ProfileActionTile({
    required this.icon,
    required this.label,
    required this.onTap,
    this.labelColor,
  });

  final IconData icon;
  final String label;
  final VoidCallback onTap;
  final Color? labelColor;

  @override
  Widget build(BuildContext context) {
    final color = labelColor ?? livePalette.text;

    return InkWell(
      onTap: onTap,
      child: Padding(
        padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 16),
        child: Row(
          children: [
            Icon(icon, size: 20, color: labelColor ?? livePalette.textMuted),
            const SizedBox(width: 12),
            Expanded(
              child: Text(
                label,
                style: TextStyle(
                  fontSize: 15,
                  fontWeight: FontWeight.w600,
                  color: color,
                ),
              ),
            ),
            Icon(Icons.chevron_right, size: 20, color: livePalette.textMuted),
          ],
        ),
      ),
    );
  }
}
