import 'package:flutter/material.dart';

import '../../theme/app_palette.dart';
import 'skeleton_bone.dart';

class ProfileSkeleton extends StatelessWidget {
  const ProfileSkeleton({super.key});

  Widget _detailRow({
    double labelWidth = 64,
    double valueWidth = 180,
  }) {
    return Row(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        const SkeletonBone(
          width: 18,
          height: 18,
          borderRadius: BorderRadius.all(Radius.circular(9)),
        ),
        const SizedBox(width: 12),
        Expanded(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              SkeletonBone(width: labelWidth, height: 10),
              const SizedBox(height: 8),
              SkeletonBone(width: valueWidth, height: 14),
            ],
          ),
        ),
      ],
    );
  }

  Widget _actionRow() {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 16),
      child: Row(
        children: const [
          SkeletonBone(
            width: 20,
            height: 20,
            borderRadius: BorderRadius.all(Radius.circular(4)),
          ),
          SizedBox(width: 12),
          Expanded(child: SkeletonBone(height: 14)),
          SizedBox(width: 12),
          SkeletonBone(
            width: 20,
            height: 20,
            borderRadius: BorderRadius.all(Radius.circular(4)),
          ),
        ],
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final bottomInset = MediaQuery.viewPaddingOf(context).bottom;

    return SkeletonScope(
      child: ListView(
        padding: EdgeInsets.only(bottom: 16 + bottomInset),
        physics: const AlwaysScrollableScrollPhysics(),
        children: [
          Container(
            width: double.infinity,
            constraints: const BoxConstraints(minHeight: 200),
            padding: const EdgeInsets.fromLTRB(20, 36, 20, 32),
            decoration: BoxDecoration(
              gradient: LinearGradient(
                begin: Alignment.topLeft,
                end: Alignment.bottomRight,
                colors: [
                  livePalette.paper,
                  livePalette.backgroundAlt,
                ],
              ),
            ),
            child: Column(
              children: const [
                SkeletonBone(
                  width: 88,
                  height: 88,
                  borderRadius: BorderRadius.all(Radius.circular(44)),
                ),
                SizedBox(height: 18),
                SkeletonBone(width: 180, height: 22),
                SizedBox(height: 10),
                SkeletonBone(width: 220, height: 15),
                SizedBox(height: 12),
                SkeletonBone(width: 72, height: 11),
              ],
            ),
          ),
          Divider(color: livePalette.border, height: 1),
          Padding(
            padding: const EdgeInsets.fromLTRB(12, 18, 12, 18),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: const [
                SkeletonBone(width: 88, height: 12),
                SizedBox(height: 14),
                SizedBox(
                  width: double.infinity,
                  child: SkeletonBone(height: 72),
                ),
              ],
            ),
          ),
          Divider(color: livePalette.border, height: 1),
          Padding(
            padding: const EdgeInsets.fromLTRB(12, 18, 12, 18),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const SkeletonBone(width: 120, height: 12),
                const SizedBox(height: 14),
                _detailRow(),
                const SizedBox(height: 14),
                _detailRow(labelWidth: 72, valueWidth: 140),
                const SizedBox(height: 14),
                _detailRow(labelWidth: 56, valueWidth: 160),
              ],
            ),
          ),
          Divider(color: livePalette.border, height: 1),
          Padding(
            padding: const EdgeInsets.fromLTRB(12, 18, 12, 18),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const SkeletonBone(width: 72, height: 12),
                const SizedBox(height: 14),
                _detailRow(labelWidth: 48, valueWidth: 200),
                const SizedBox(height: 14),
                _detailRow(labelWidth: 52, valueWidth: 120),
              ],
            ),
          ),
          Divider(color: livePalette.border, height: 1),
          _actionRow(),
          Divider(color: livePalette.border, height: 1),
          _actionRow(),
          Divider(color: livePalette.border, height: 1),
          _actionRow(),
        ],
      ),
    );
  }
}
