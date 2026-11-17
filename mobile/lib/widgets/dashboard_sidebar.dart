import 'package:cloud_firestore/cloud_firestore.dart';
import 'package:flutter/material.dart';

import '../api/users_api.dart';
import '../theme/app_palette.dart';
import '../utils/image_url.dart';
import 'skeletons/skeletons.dart';

class DashboardSidebar extends StatefulWidget {
  const DashboardSidebar({
    super.key,
    required this.userUid,
    required this.onOpenProfile,
    required this.onOpenMessages,
  });

  final String userUid;
  final VoidCallback onOpenProfile;
  final VoidCallback onOpenMessages;

  @override
  State<DashboardSidebar> createState() => _DashboardSidebarState();
}

class _DashboardSidebarState extends State<DashboardSidebar> {
  Map<String, dynamic>? _user;
  bool _loading = true;

  @override
  void initState() {
    super.initState();
    _loadUser();
  }

  Future<void> _loadUser() async {
    try {
      final user = await fetchUser(widget.userUid);
      if (!mounted) return;
      setState(() {
        _user = user;
        _loading = false;
      });
    } catch (_) {
      if (!mounted) return;
      setState(() => _loading = false);
    }
  }

  void _openProfile() {
    Navigator.pop(context);
    widget.onOpenProfile();
  }

  void _openMessages() {
    Navigator.pop(context);
    widget.onOpenMessages();
  }

  @override
  Widget build(BuildContext context) {
    return Drawer(
      backgroundColor: livePalette.navbarBackground,
      child: SafeArea(
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            if (_loading)
              const SidebarProfileSkeleton()
            else
              _ProfileHeader(
                name: _user != null ? formatUserName(_user!) : 'Profile',
                email: _user?['email']?.toString() ?? '',
                photoUrl: normalizeNetworkImageUrl(_user?['photoURL']?.toString()),
                isVip: isVipUser(_user),
              ),
            Divider(color: livePalette.navbarBorder, height: 1),
            _SidebarNavItem(
              icon: Icons.person_outline,
              label: 'Profile',
              onTap: _openProfile,
            ),
            StreamBuilder<DocumentSnapshot<Map<String, dynamic>>>(
              stream: FirebaseFirestore.instance
                  .collection('chatThreads')
                  .doc(widget.userUid)
                  .snapshots(),
              builder: (context, snapshot) {
                final unread = snapshot.data?.data()?['customerUnreadCount'];
                final count = unread is num ? unread.toInt() : 0;
                return _SidebarNavItem(
                  icon: Icons.chat_bubble_outline,
                  label: 'Messages',
                  badgeCount: count,
                  onTap: _openMessages,
                );
              },
            ),
          ],
        ),
      ),
    );
  }
}

class _ProfileHeader extends StatelessWidget {
  const _ProfileHeader({
    required this.name,
    required this.email,
    required this.photoUrl,
    this.isVip = false,
  });

  final String name;
  final String email;
  final String? photoUrl;
  final bool isVip;

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.fromLTRB(16, 20, 16, 20),
      child: Row(
        children: [
          CircleAvatar(
            radius: 28,
            backgroundColor: livePalette.navHover,
            foregroundColor: livePalette.primary,
            backgroundImage: networkImageProvider(photoUrl),
            child: photoUrl == null
                ? Text(
                    name.isNotEmpty ? name[0].toUpperCase() : '?',
                    style: const TextStyle(
                      fontSize: 20,
                      fontWeight: FontWeight.w700,
                    ),
                  )
                : null,
          ),
          const SizedBox(width: 14),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  name,
                  maxLines: 1,
                  overflow: TextOverflow.ellipsis,
                  style: TextStyle(
                    fontSize: 16,
                    fontWeight: FontWeight.w700,
                    color: livePalette.navbarText,
                  ),
                ),
                if (email.isNotEmpty) ...[
                  const SizedBox(height: 4),
                  Text(
                    email,
                    maxLines: 1,
                    overflow: TextOverflow.ellipsis,
                    style: TextStyle(
                      fontSize: 13,
                      color: livePalette.navbarText.withValues(alpha: 0.72),
                    ),
                  ),
                ],
                if (isVip) ...[
                  const SizedBox(height: 6),
                  Container(
                    padding: const EdgeInsets.symmetric(
                      horizontal: 8,
                      vertical: 3,
                    ),
                    decoration: BoxDecoration(
                      color: const Color(0xFFFFF3E0),
                      borderRadius: BorderRadius.circular(12),
                      border: Border.all(color: const Color(0xFFFFB74D)),
                    ),
                    child: const Text(
                      'VIP · ₱100 off',
                      style: TextStyle(
                        fontSize: 11,
                        fontWeight: FontWeight.w700,
                        color: Color(0xFFE65100),
                      ),
                    ),
                  ),
                ],
              ],
            ),
          ),
        ],
      ),
    );
  }
}

class _SidebarNavItem extends StatelessWidget {
  const _SidebarNavItem({
    required this.icon,
    required this.label,
    required this.onTap,
    this.badgeCount = 0,
  });

  final IconData icon;
  final String label;
  final VoidCallback onTap;
  final int badgeCount;

  @override
  Widget build(BuildContext context) {
    return Material(
      color: Colors.transparent,
      child: InkWell(
        onTap: onTap,
        child: Padding(
          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 14),
          child: Row(
            children: [
              Icon(icon, size: 22, color: livePalette.navbarText),
              const SizedBox(width: 14),
              Expanded(
                child: Text(
                  label,
                  style: TextStyle(
                    fontSize: 15,
                    fontWeight: FontWeight.w500,
                    color: livePalette.navbarText,
                  ),
                ),
              ),
              if (badgeCount > 0)
                Container(
                  constraints: const BoxConstraints(minWidth: 20),
                  padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
                  decoration: BoxDecoration(
                    color: livePalette.error,
                    borderRadius: BorderRadius.circular(999),
                  ),
                  child: Text(
                    badgeCount > 99 ? '99+' : '$badgeCount',
                    textAlign: TextAlign.center,
                    style: TextStyle(
                      fontSize: 11,
                      fontWeight: FontWeight.w700,
                      color: livePalette.primaryContrast,
                    ),
                  ),
                ),
            ],
          ),
        ),
      ),
    );
  }
}
