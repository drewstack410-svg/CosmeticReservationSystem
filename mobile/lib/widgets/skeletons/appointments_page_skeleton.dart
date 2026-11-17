import 'package:flutter/material.dart';

import 'doctors_section_skeleton.dart';
import 'services_section_skeleton.dart';
import 'skeleton_bone.dart';

class AppointmentsPageSkeleton extends StatelessWidget {
  const AppointmentsPageSkeleton({super.key});

  @override
  Widget build(BuildContext context) {
    return SkeletonScope(
      child: SingleChildScrollView(
        padding: const EdgeInsets.fromLTRB(16, 12, 16, 24),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: const [
            SkeletonBone(width: 160, height: 18),
            SizedBox(height: 8),
            SkeletonBone(width: 220, height: 12),
            SizedBox(height: 16),
            SkeletonBone(width: 72, height: 13),
            SizedBox(height: 8),
            SkeletonBone(
              width: double.infinity,
              height: 40,
              borderRadius: BorderRadius.all(Radius.circular(8)),
            ),
            SizedBox(height: 8),
            ServicesSectionSkeleton(itemCount: 3),
            SizedBox(height: 16),
            SkeletonBone(width: 56, height: 13),
            SizedBox(height: 8),
            _DoctorRowSkeleton(),
            SizedBox(height: 16),
            SkeletonBone(width: 40, height: 13),
            SizedBox(height: 8),
            SkeletonBone(
              width: double.infinity,
              height: 44,
              borderRadius: BorderRadius.all(Radius.circular(10)),
            ),
            SizedBox(height: 16),
            SkeletonBone(width: 40, height: 13),
            SizedBox(height: 8),
            SkeletonBone(
              width: double.infinity,
              height: 44,
              borderRadius: BorderRadius.all(Radius.circular(10)),
            ),
          ],
        ),
      ),
    );
  }
}

class _DoctorRowSkeleton extends StatelessWidget {
  const _DoctorRowSkeleton();

  @override
  Widget build(BuildContext context) {
    return const SizedBox(
      height: 108,
      child: DoctorsSectionSkeleton(itemCount: 4),
    );
  }
}
