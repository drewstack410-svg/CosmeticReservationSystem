import 'package:flutter/material.dart';

import 'skeleton_bone.dart';

class LoginSkeleton extends StatelessWidget {
  const LoginSkeleton({super.key});

  @override
  Widget build(BuildContext context) {
    return SkeletonScope(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Center(
            child: SkeletonBone(
              width: 150,
              height: 150,
              borderRadius: BorderRadius.circular(8),
            ),
          ),
          const SizedBox(height: 24),
          const SkeletonBone(width: 100, height: 28),
          const SizedBox(height: 24),
          const SizedBox(
            width: double.infinity,
            child: SkeletonBone(height: 56),
          ),
          const SizedBox(height: 16),
          const SizedBox(
            width: double.infinity,
            child: SkeletonBone(height: 56),
          ),
          const SizedBox(height: 24),
          const SizedBox(
            width: double.infinity,
            child: SkeletonBone(height: 48),
          ),
          const SizedBox(height: 16),
          Center(
            child: Row(
              mainAxisSize: MainAxisSize.min,
              children: const [
                SkeletonBone(width: 150, height: 14),
                SizedBox(width: 8),
                SkeletonBone(width: 64, height: 14),
              ],
            ),
          ),
        ],
      ),
    );
  }
}
