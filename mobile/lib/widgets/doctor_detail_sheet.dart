import 'package:flutter/material.dart';

import '../api/doctors_api.dart';
import '../screens/dashboard.dart';
import '../theme/app_palette.dart';
import '../utils/image_url.dart';

void showDoctorDetailSheet(
  BuildContext context, {
  required Map<String, dynamic> doctorData,
  required String userUid,
}) {
  showModalBottomSheet<void>(
    context: context,
    isScrollControlled: true,
    backgroundColor: livePalette.paper,
    shape: const RoundedRectangleBorder(
      borderRadius: BorderRadius.vertical(top: Radius.circular(16)),
    ),
    builder: (_) => DoctorDetailSheet(
      doctorData: doctorData,
      userUid: userUid,
    ),
  );
}

class DoctorDetailSheet extends StatelessWidget {
  const DoctorDetailSheet({
    super.key,
    required this.doctorData,
    required this.userUid,
  });

  final Map<String, dynamic> doctorData;
  final String userUid;

  @override
  Widget build(BuildContext context) {
    final name = doctorDisplayName(doctorData);
    final specialty = formatDoctorSpecialties(doctorData);
    final specialtyLabel = specialty.isNotEmpty ? specialty : 'General';
    final description =
        doctorData['description']?.toString() ?? 'No additional information.';
    final imageUrl = normalizeNetworkImageUrl(doctorPhotoUrl(doctorData));
    final bottomInset = MediaQuery.paddingOf(context).bottom;
    final maxHeight = MediaQuery.sizeOf(context).height * 0.72;

    return ConstrainedBox(
      constraints: BoxConstraints(maxHeight: maxHeight),
      child: Padding(
        padding: EdgeInsets.fromLTRB(16, 12, 16, 16 + bottomInset),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.stretch,
          children: [
            Center(
              child: Container(
                width: 36,
                height: 4,
                decoration: BoxDecoration(
                  color: livePalette.border,
                  borderRadius: BorderRadius.circular(4),
                ),
              ),
            ),
            const SizedBox(height: 16),
            Center(
              child: CircleAvatar(
                radius: 44,
                backgroundColor: livePalette.backgroundAlt,
                backgroundImage: networkImageProvider(imageUrl),
                child: imageUrl == null
                    ? Icon(Icons.person, color: livePalette.primary, size: 44)
                    : null,
              ),
            ),
            const SizedBox(height: 14),
            Text(
              name,
              textAlign: TextAlign.center,
              style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w600),
            ),
            const SizedBox(height: 4),
            Text(
              specialtyLabel,
              textAlign: TextAlign.center,
              style: TextStyle(fontSize: 13, color: livePalette.primary),
            ),
            const SizedBox(height: 14),
            Text(
              'About',
              style: TextStyle(
                fontSize: 12,
                fontWeight: FontWeight.w600,
                color: livePalette.textMuted,
              ),
            ),
            const SizedBox(height: 8),
            Expanded(
              child: SingleChildScrollView(
                child: Text(
                  description,
                  style: TextStyle(
                    fontSize: 13,
                    height: 1.5,
                    color: livePalette.textMuted,
                  ),
                ),
              ),
            ),
            const SizedBox(height: 16),
            SizedBox(
              height: 44,
              child: FilledButton(
                onPressed: () {
                  Navigator.pop(context);
                  Navigator.push(
                    context,
                    MaterialPageRoute(
                      builder: (_) => DashboardPage(
                        userUid: userUid,
                        initialIndex: 1,
                      ),
                    ),
                  );
                },
                child: const Text('Book appointment'),
              ),
            ),
          ],
        ),
      ),
    );
  }
}
