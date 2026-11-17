import 'package:flutter/material.dart';

import '../../theme/app_palette.dart';

/// Provides a shared pulse animation for [SkeletonBone] descendants.
class SkeletonScope extends StatefulWidget {
  const SkeletonScope({super.key, required this.child});

  final Widget child;

  static double valueOf(BuildContext context) {
    final scope = context
        .dependOnInheritedWidgetOfExactType<_SkeletonScopeData>();
    return scope?.value ?? 0;
  }

  @override
  State<SkeletonScope> createState() => _SkeletonScopeState();
}

class _SkeletonScopeState extends State<SkeletonScope>
    with SingleTickerProviderStateMixin {
  late final AnimationController _pulse;

  @override
  void initState() {
    super.initState();
    _pulse = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 1100),
    )..repeat(reverse: true);
  }

  @override
  void dispose() {
    _pulse.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return AnimatedBuilder(
      animation: _pulse,
      builder: (context, child) => _SkeletonScopeData(
        value: _pulse.value,
        child: child!,
      ),
      child: widget.child,
    );
  }
}

class _SkeletonScopeData extends InheritedWidget {
  const _SkeletonScopeData({
    required this.value,
    required super.child,
  });

  final double value;

  @override
  bool updateShouldNotify(_SkeletonScopeData oldWidget) {
    return oldWidget.value != value;
  }
}

/// Themed pulsing placeholder bar used across skeleton loaders.
class SkeletonBone extends StatelessWidget {
  const SkeletonBone({
    super.key,
    this.width,
    required this.height,
    this.borderRadius = BorderRadius.zero,
  });

  final double? width;
  final double height;
  final BorderRadius borderRadius;

  @override
  Widget build(BuildContext context) {
    final t = SkeletonScope.valueOf(context);

    return Container(
      width: width,
      height: height,
      decoration: BoxDecoration(
        color: Color.lerp(
          livePalette.backgroundAlt,
          livePalette.border,
          t,
        ),
        borderRadius: borderRadius,
      ),
    );
  }
}
