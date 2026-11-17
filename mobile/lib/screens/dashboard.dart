import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../api/users_api.dart';
import '../providers/theme_provider.dart';
import '../theme/app_palette.dart';
import '../utils/image_url.dart';
import '../widgets/dashboard_sidebar.dart';
import '../widgets/notification_bell.dart';
import '../screens/home_page.dart';
import '../screens/appointments_page.dart';
import '../screens/history_page.dart';
import '../screens/account_page.dart';
import '../screens/chat_page.dart';
import '../services/push_notifications.dart';

class DashboardPage extends StatefulWidget {
  final String userUid;
  final int initialIndex;

  const DashboardPage({
    super.key,
    required this.userUid,
    this.initialIndex = 0,
  });

  @override
  State<DashboardPage> createState() => _DashboardPageState();
}

class _DashboardPageState extends State<DashboardPage> {
  late int _selectedIndex;
  late final List<Widget> _pages;
  final GlobalKey<AppointmentsPageState> _appointmentsKey =
      GlobalKey<AppointmentsPageState>();
  String? _profileImageUrl;
  bool _isLoadingImage = true;

  @override
  void initState() {
    super.initState();
    _selectedIndex = widget.initialIndex.clamp(0, 2);

    _pages = [
      HomePage(
        userUid: widget.userUid,
        onViewAllAppointments: () => _onItemTapped(2),
      ),
      AppointmentsPage(
        key: _appointmentsKey,
        userUid: widget.userUid,
      ),
      HistoryPage(userUid: widget.userUid),
    ];

    _loadUserProfileImage();
    PushNotifications.start().then((_) {
      if (!mounted) return;
      WidgetsBinding.instance.addPostFrameCallback((_) {
        PushNotifications.consumePending();
      });
    });
  }

  Future<void> _loadUserProfileImage() async {
    try {
      final user = await fetchUser(widget.userUid);

      if (!mounted) return;

      String? imageUrl = normalizeNetworkImageUrl(user?['photoURL']?.toString());
      final validIdMap = user?['valid_id'];
      if (imageUrl == null && validIdMap is Map) {
        imageUrl = normalizeNetworkImageUrl(validIdMap['imageUrl']?.toString()) ??
            normalizeNetworkImageUrl(validIdMap['faceJpgUrl']?.toString());
      }

      setState(() {
        _profileImageUrl = imageUrl;
        _isLoadingImage = false;
      });
    } catch (e) {
      debugPrint('Error loading profile image: $e');
      if (mounted) {
        setState(() {
          _isLoadingImage = false;
        });
      }
    }
  }

  void _onItemTapped(int index) {
    setState(() {
      _selectedIndex = index;
    });
  }

  void _onCenterNavTap() {
    if (_selectedIndex == 1) {
      // Opens booking payment (reservation fee when configured).
      _appointmentsKey.currentState?.submitReservation();
      return;
    }
    _onItemTapped(1);
  }

  void _openMessages() {
    ChatPage.open(context, userUid: widget.userUid);
  }

  void _openProfile() {
    Navigator.push(
      context,
      MaterialPageRoute(
        builder: (context) => Scaffold(
          appBar: AppBar(title: const Text('Profile')),
          body: AccountPage(userUid: widget.userUid),
        ),
      ),
    ).then((_) {
      if (mounted) _loadUserProfileImage();
    });
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      drawer: DashboardSidebar(
        userUid: widget.userUid,
        onOpenProfile: _openProfile,
        onOpenMessages: _openMessages,
      ),
      appBar: AppBar(
        centerTitle: false,
        titleSpacing: 0,
        title: Consumer<ThemeProvider>(
          builder: (context, themeProvider, _) {
            return Padding(
              padding: const EdgeInsets.only(left: 4),
              child: Text(
                themeProvider.company.companyName,
                style: const TextStyle(
                  fontWeight: FontWeight.bold,
                  fontSize: 18,
                ),
                overflow: TextOverflow.ellipsis,
              ),
            );
          },
        ),
        bottom: PreferredSize(
          preferredSize: const Size.fromHeight(1),
          child: Divider(height: 1, color: livePalette.navbarBorder),
        ),
        actions: [
          NotificationBell(userUid: widget.userUid),
          Padding(
            padding: const EdgeInsets.only(right: 12.0),
            child: _isLoadingImage
                ? const SizedBox(
                    width: 40,
                    height: 40,
                    child: Center(
                      child: CircularProgressIndicator(
                        strokeWidth: 2,
                      ),
                    ),
                  )
                : InkWell(
                    onTap: _openProfile,
                    customBorder: const CircleBorder(),
                    child: CircleAvatar(
                      radius: 20,
                      backgroundColor: livePalette.navHover,
                      backgroundImage: networkImageProvider(_profileImageUrl),
                      child: _profileImageUrl == null
                          ? Icon(Icons.person, color: livePalette.textMuted)
                          : null,
                    ),
                  ),
          ),
        ],
      ),
      body: _pages[_selectedIndex],
      bottomNavigationBar: _DashboardBottomNav(
        selectedIndex: _selectedIndex,
        onHomeTap: () => _onItemTapped(0),
        onCenterTap: _onCenterNavTap,
        onHistoryTap: () => _onItemTapped(2),
      ),
    );
  }
}

class _DashboardBottomNav extends StatelessWidget {
  const _DashboardBottomNav({
    required this.selectedIndex,
    required this.onHomeTap,
    required this.onCenterTap,
    required this.onHistoryTap,
  });

  final int selectedIndex;
  final VoidCallback onHomeTap;
  final VoidCallback onCenterTap;
  final VoidCallback onHistoryTap;

  bool get _isReserveMode => selectedIndex == 1;

  @override
  Widget build(BuildContext context) {
    final primary = livePalette.navbarTextActive;

    return Container(
      decoration: BoxDecoration(
        color: livePalette.footerBackground,
        border: Border(top: BorderSide(color: livePalette.footerBorder)),
        boxShadow: [
          BoxShadow(
            color: livePalette.ink.withValues(alpha: 0.05),
            blurRadius: 10,
            offset: const Offset(0, -2),
          ),
        ],
      ),
      child: SafeArea(
        top: false,
        child: SizedBox(
          height: 68,
          child: Row(
            children: [
              Expanded(
                child: _SideNavItem(
                  icon: Icons.home_outlined,
                  selectedIcon: Icons.home,
                  label: 'Home',
                  selected: selectedIndex == 0,
                  activeColor: primary,
                  onTap: onHomeTap,
                ),
              ),
              SizedBox(
                width: 76,
                child: _CenterNavButton(
                  isReserveMode: _isReserveMode,
                  selected: _isReserveMode,
                  onTap: onCenterTap,
                ),
              ),
              Expanded(
                child: _SideNavItem(
                  icon: Icons.history_outlined,
                  selectedIcon: Icons.history,
                  label: 'Appointments',
                  selected: selectedIndex == 2,
                  activeColor: primary,
                  onTap: onHistoryTap,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _SideNavItem extends StatelessWidget {
  const _SideNavItem({
    required this.icon,
    required this.selectedIcon,
    required this.label,
    required this.selected,
    required this.activeColor,
    required this.onTap,
  });

  final IconData icon;
  final IconData selectedIcon;
  final String label;
  final bool selected;
  final Color activeColor;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final color = selected ? activeColor : livePalette.footerTextMuted;

    return InkWell(
      onTap: onTap,
      child: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          Icon(selected ? selectedIcon : icon, color: color, size: 24),
          const SizedBox(height: 4),
          Text(
            label,
            style: TextStyle(
              fontSize: 11,
              fontWeight: selected ? FontWeight.w600 : FontWeight.w500,
              color: color,
            ),
          ),
        ],
      ),
    );
  }
}

class _CenterNavButton extends StatelessWidget {
  const _CenterNavButton({
    required this.isReserveMode,
    required this.selected,
    required this.onTap,
  });

  final bool isReserveMode;
  final bool selected;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    final label = isReserveMode ? 'Reserve' : 'Book';
    final icon = isReserveMode
        ? Icons.event_available_outlined
        : Icons.event_available_outlined;
    final backgroundColor =
        isReserveMode ? livePalette.primary : livePalette.footerText;
    final foregroundColor =
        isReserveMode ? livePalette.primaryContrast : livePalette.footerBackground;

    return Transform.translate(
      offset: const Offset(0, -14),
      child: Material(
        elevation: selected ? 6 : 4,
        shadowColor: (isReserveMode ? livePalette.primary : livePalette.footerBackground)
            .withValues(alpha: 0.35),
        shape: const CircleBorder(),
        color: backgroundColor,
        child: InkWell(
          onTap: onTap,
          customBorder: const CircleBorder(),
          child: Container(
            width: 62,
            height: 62,
            alignment: Alignment.center,
            decoration: BoxDecoration(
              shape: BoxShape.circle,
              border: selected
                  ? Border.all(
                      color: isReserveMode
                          ? livePalette.primaryContrast
                          : livePalette.footerLinkHover,
                      width: 2,
                    )
                  : isReserveMode
                      ? null
                      : Border.all(color: livePalette.footerBorder, width: 1),
            ),
            child: Column(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                Icon(
                  icon,
                  size: 20,
                  color: foregroundColor,
                ),
                const SizedBox(height: 2),
                Text(
                  label,
                  style: TextStyle(
                    color: foregroundColor,
                    fontSize: 11,
                    fontWeight: FontWeight.w700,
                    letterSpacing: 0.2,
                  ),
                ),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
