import 'package:flutter/material.dart';

import 'skeleton_bone.dart';

class DoctorsSectionSkeleton extends StatelessWidget {
  const DoctorsSectionSkeleton({super.key, this.itemCount = 4});

  final int itemCount;

  @override
  Widget build(BuildContext context) {
    return SkeletonScope(
      child: SizedBox(
        height: 98,
        child: ListView.separated(
          scrollDirection: Axis.horizontal,
          itemCount: itemCount,
          separatorBuilder: (_, __) => const SizedBox(width: 10),
          itemBuilder: (_, __) => const SizedBox(
            width: 76,
            child: Column(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                SkeletonBone(width: 52, height: 52, borderRadius: BorderRadius.all(Radius.circular(26))),
                SizedBox(height: 6),
                SkeletonBone(width: 56, height: 10),
                SizedBox(height: 4),
                SkeletonBone(width: 48, height: 9),
              ],
            ),
          ),
        ),
      ),
    );
  }
}
