import 'package:flutter/material.dart';

import 'skeleton_bone.dart';

class SidebarProfileSkeleton extends StatelessWidget {
  const SidebarProfileSkeleton({super.key});

  @override
  Widget build(BuildContext context) {
    return SkeletonScope(
      child: Padding(
        padding: const EdgeInsets.fromLTRB(16, 20, 16, 20),
        child: Row(
          children: [
            const SkeletonBone(
              width: 56,
              height: 56,
              borderRadius: BorderRadius.all(Radius.circular(28)),
            ),
            const SizedBox(width: 14),
            Expanded(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: const [
                  SkeletonBone(width: 140, height: 16),
                  SizedBox(height: 8),
                  SkeletonBone(width: 180, height: 13),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}
