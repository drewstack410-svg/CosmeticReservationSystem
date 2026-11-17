import 'package:flutter/material.dart';

import 'skeleton_bone.dart';

class AppointmentDescriptionSkeleton extends StatelessWidget {
  const AppointmentDescriptionSkeleton({super.key});

  @override
  Widget build(BuildContext context) {
    return const SkeletonScope(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          SkeletonBone(width: double.infinity, height: 12),
          SizedBox(height: 10),
          SkeletonBone(width: double.infinity, height: 12),
          SizedBox(height: 10),
          SkeletonBone(width: double.infinity, height: 12),
          SizedBox(height: 10),
          SkeletonBone(width: 220, height: 12),
        ],
      ),
    );
  }
}
