import 'package:flutter/material.dart';

import '../../theme/app_palette.dart';
import 'skeleton_bone.dart';

class HistoryPageSkeleton extends StatelessWidget {
  const HistoryPageSkeleton({super.key, this.itemCount = 5});

  final int itemCount;

  @override
  Widget build(BuildContext context) {
    return SkeletonScope(
      child: ListView.builder(
        padding: const EdgeInsets.fromLTRB(12, 12, 12, 16),
        itemCount: itemCount,
        itemBuilder: (context, index) => const Padding(
          padding: EdgeInsets.only(bottom: 12),
          child: _HistoryItemSkeleton(),
        ),
      ),
    );
  }
}

class _HistoryItemSkeleton extends StatelessWidget {
  const _HistoryItemSkeleton();

  @override
  Widget build(BuildContext context) {
    return DecoratedBox(
      decoration: BoxDecoration(
        color: livePalette.paper,
        borderRadius: BorderRadius.circular(12),
        border: Border.all(color: livePalette.border),
      ),
      child: const Row(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          SkeletonBone(width: 88, height: 88),
          Expanded(
            child: Padding(
              padding: EdgeInsets.fromLTRB(12, 12, 12, 12),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  SkeletonBone(width: 160, height: 15),
                  SizedBox(height: 6),
                  SkeletonBone(width: 120, height: 13),
                  SizedBox(height: 8),
                  SkeletonBone(width: 140, height: 12),
                ],
              ),
            ),
          ),
        ],
      ),
    );
  }
}
