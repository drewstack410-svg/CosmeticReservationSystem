import 'package:flutter/material.dart';

import '../api/doctors_api.dart';
import '../config/api_client.dart';
import '../theme/app_palette.dart';
import '../utils/image_url.dart';
import 'doctor_detail_sheet.dart';
import 'skeletons/doctors_section_skeleton.dart';

class DoctorsSection extends StatefulWidget {
  const DoctorsSection({super.key, required this.userUid});

  final String userUid;

  @override
  State<DoctorsSection> createState() => _DoctorsSectionState();
}

class _DoctorsSectionState extends State<DoctorsSection> {
  late Future<List<Map<String, dynamic>>> _doctorsFuture;

  @override
  void initState() {
    super.initState();
    _doctorsFuture = fetchDoctors();
  }

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        const _SectionLabel(title: 'Specialist'),
        const SizedBox(height: 10),
        FutureBuilder<List<Map<String, dynamic>>>(
          future: _doctorsFuture,
          builder: (context, snapshot) {
            if (snapshot.connectionState == ConnectionState.waiting) {
              return const DoctorsSectionSkeleton();
            }

            if (snapshot.hasError) {
              final message = snapshot.error is ApiException
                  ? (snapshot.error as ApiException).message
                  : 'Failed to load specialists.';
              return Text(message,
                  style: TextStyle(color: livePalette.error, fontSize: 13));
            }

            final doctors = snapshot.data ?? [];
            if (doctors.isEmpty) {
              return Text(
                'No specialists yet.',
                style: TextStyle(color: livePalette.textMuted, fontSize: 13),
              );
            }

            return SizedBox(
              height: 98,
              child: ListView.separated(
                scrollDirection: Axis.horizontal,
                itemCount: doctors.length,
                separatorBuilder: (_, __) => const SizedBox(width: 10),
                itemBuilder: (context, index) {
                  final doctor = doctors[index];
                  final specialty = formatDoctorSpecialties(doctor);
                  final imageUrl = normalizeNetworkImageUrl(
                    doctor['photoURL']?.toString() ??
                        doctor['imageUrl']?.toString(),
                  );

                  return _DoctorChip(
                    name: doctor['name']?.toString() ?? 'Doctor',
                    specialty: specialty,
                    imageUrl: imageUrl,
                    onTap: () {
                      showDoctorDetailSheet(
                        context,
                        doctorData: doctor,
                        userUid: widget.userUid,
                      );
                    },
                  );
                },
              ),
            );
          },
        ),
      ],
    );
  }
}

class _DoctorChip extends StatelessWidget {
  const _DoctorChip({
    required this.name,
    required this.specialty,
    required this.onTap,
    this.imageUrl,
  });

  final String name;
  final String specialty;
  final String? imageUrl;
  final VoidCallback onTap;

  @override
  Widget build(BuildContext context) {
    return SizedBox(
      width: 76,
      child: Material(
        color: Colors.transparent,
        child: InkWell(
          onTap: onTap,
          borderRadius: BorderRadius.circular(10),
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              CircleAvatar(
                radius: 26,
                backgroundColor: livePalette.backgroundAlt,
                backgroundImage: networkImageProvider(imageUrl),
                child: imageUrl == null
                    ? Icon(Icons.person, color: livePalette.primary, size: 28)
                    : null,
              ),
              const SizedBox(height: 6),
              Text(
                name,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                textAlign: TextAlign.center,
                style:
                    const TextStyle(fontSize: 11, fontWeight: FontWeight.w600),
              ),
              Text(
                specialty,
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
                textAlign: TextAlign.center,
                style: TextStyle(fontSize: 10, color: livePalette.textMuted),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _SectionLabel extends StatelessWidget {
  const _SectionLabel({required this.title});

  final String title;

  @override
  Widget build(BuildContext context) {
    return Text(
      title,
      style: TextStyle(
        fontSize: 15,
        fontWeight: FontWeight.w600,
        color: livePalette.text,
        letterSpacing: 0.2,
      ),
    );
  }
}
