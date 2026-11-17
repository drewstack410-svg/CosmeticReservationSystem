import 'package:flutter/material.dart';

import '../widgets/announcement_section.dart';
import '../widgets/services_section.dart';
import '../widgets/doctors_section.dart';
import '../widgets/upcoming_appointments_section.dart';
import '../widgets/vip_fee_ad.dart';

class HomePage extends StatelessWidget {
  final String userUid;
  final VoidCallback? onViewAllAppointments;

  const HomePage({
    super.key,
    required this.userUid,
    this.onViewAllAppointments,
  });

  @override
  Widget build(BuildContext context) {
    return SingleChildScrollView(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          const AnnouncementSection(),
          Padding(
            padding: const EdgeInsets.all(16),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                VipFeeAd(userUid: userUid),
                UpcomingAppointmentsSection(
                  userUid: userUid,
                  onViewMore: onViewAllAppointments,
                ),
                ServicesSection(userUid: userUid),
                const SizedBox(height: 18),
                DoctorsSection(userUid: userUid),
              ],
            ),
          ),
        ],
      ),
    );
  }
}
