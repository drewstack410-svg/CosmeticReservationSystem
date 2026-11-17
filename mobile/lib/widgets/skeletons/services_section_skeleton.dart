import 'package:flutter/material.dart';

import '../../theme/app_palette.dart';
import 'skeleton_bone.dart';

class ServicesSectionSkeleton extends StatelessWidget {
  const ServicesSectionSkeleton({super.key, this.itemCount = 3});

  final int itemCount;

  @override
  Widget build(BuildContext context) {
    return SkeletonScope(
      child: SizedBox(
        height: 148,
        child: ListView.separated(
          scrollDirection: Axis.horizontal,
          itemCount: itemCount,
          separatorBuilder: (_, __) => const SizedBox(width: 10),
          itemBuilder: (_, __) => Container(
            width: 152,
            decoration: BoxDecoration(
              border: Border.all(color: livePalette.border),
              borderRadius: BorderRadius.zero,
            ),
            clipBehavior: Clip.antiAlias,
            child: const Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                SkeletonBone(height: 72),
                Padding(
                  padding: EdgeInsets.fromLTRB(8, 7, 8, 8),
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      SkeletonBone(width: 100, height: 12),
                      SizedBox(height: 6),
                      SkeletonBone(width: 72, height: 10),
                      SizedBox(height: 10),
                      SkeletonBone(width: 48, height: 12),
                    ],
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
