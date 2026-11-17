import 'package:flutter/material.dart';

import '../api/doctors_api.dart';
import '../theme/app_palette.dart';
import '../utils/image_url.dart';
import 'doctor_detail_sheet.dart';

class ServiceDoctorsStrip extends StatelessWidget {
  const ServiceDoctorsStrip({
    super.key,
    required this.doctors,
    required this.userUid,
    this.specialty,
  });

  final List<Map<String, dynamic>> doctors;
  final String userUid;
  final String? specialty;

  @override
  Widget build(BuildContext context) {
    if (specialty == null || specialty!.trim().isEmpty) {
      return const SizedBox.shrink();
    }

    if (doctors.isEmpty) {
      return Padding(
        padding: const EdgeInsets.fromLTRB(12, 0, 12, 12),
        child: Text(
          'No specialists available for $specialty yet.',
          style: TextStyle(color: livePalette.textMuted, fontSize: 13),
        ),
      );
    }

    return Padding(
      padding: const EdgeInsets.fromLTRB(12, 0, 12, 12),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            'Specialist · $specialty',
            style: TextStyle(
              color: livePalette.textMuted,
              fontSize: 12,
              fontWeight: FontWeight.w600,
            ),
          ),
          const SizedBox(height: 8),
          SingleChildScrollView(
            scrollDirection: Axis.horizontal,
            child: Row(
              children: doctors.map((doctor) {
                final name = doctorDisplayName(doctor);
                final imageUrl = normalizeNetworkImageUrl(doctorPhotoUrl(doctor));

                return Padding(
                  padding: const EdgeInsets.only(right: 10),
                  child: InkWell(
                    onTap: () {
                      showDoctorDetailSheet(
                        context,
                        doctorData: doctor,
                        userUid: userUid,
                      );
                    },
                    child: Container(
                      width: 120,
                      padding: const EdgeInsets.all(10),
                      decoration: BoxDecoration(
                        color: livePalette.backgroundAlt,
                        border: Border.all(color: livePalette.border),
                      ),
                      child: Column(
                        children: [
                          CircleAvatar(
                            radius: 24,
                            backgroundColor: livePalette.paper,
                            backgroundImage: networkImageProvider(imageUrl),
                            child: imageUrl == null
                                ? Icon(Icons.person, color: livePalette.primary)
                                : null,
                          ),
                          const SizedBox(height: 6),
                          Text(
                            name,
                            maxLines: 2,
                            overflow: TextOverflow.ellipsis,
                            textAlign: TextAlign.center,
                            style: const TextStyle(
                              fontWeight: FontWeight.w600,
                              fontSize: 12,
                            ),
                          ),
                        ],
                      ),
                    ),
                  ),
                );
              }).toList(),
            ),
          ),
        ],
      ),
    );
  }
}
