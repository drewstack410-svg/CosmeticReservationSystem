import 'dart:math' show cos, pi, sin;

import 'package:flutter/material.dart';

import 'app_palette.dart';

/// Parses CSS `linear-gradient(135deg, #color1 0%, #color2 100%)` into Flutter.
LinearGradient? parseCssLinearGradient(String input) {
  final value = input.trim();
  final match = RegExp(
    r'linear-gradient\(\s*([0-9.]+)\s*deg\s*,\s*(.+)\)\s*$',
    caseSensitive: false,
  ).firstMatch(value);
  if (match == null) return null;

  final degrees = double.tryParse(match.group(1)!) ?? 135;
  final body = match.group(2)!;

  final colorStopRegex = RegExp(
    r'(#[0-9a-fA-F]{3,8}|rgba?\([^)]+\))\s*(\d+(?:\.\d+)?%)?',
    caseSensitive: false,
  );

  final colors = <Color>[];
  final stops = <double>[];

  for (final stopMatch in colorStopRegex.allMatches(body)) {
    colors.add(parseThemeColor(stopMatch.group(1)!));
    final stopText = stopMatch.group(2);
    if (stopText != null) {
      stops.add(double.parse(stopText.replaceAll('%', '')) / 100.0);
    }
  }

  if (colors.length < 2) return null;

  final resolvedStops = stops.length == colors.length
      ? stops
      : List.generate(colors.length, (index) => index / (colors.length - 1));

  final radians = (degrees - 90) * pi / 180;
  final begin = Alignment(cos(radians), sin(radians));
  final end = Alignment(-cos(radians), -sin(radians));

  return LinearGradient(
    begin: begin,
    end: end,
    colors: colors,
    stops: resolvedStops,
  );
}

extension AppPaletteGradients on AppPalette {
  LinearGradient get buttonGradient {
    return parseCssLinearGradient(this['gradientButton']) ??
        LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [secondary, primaryLight],
        );
  }

  LinearGradient get buttonGradientHover {
    return parseCssLinearGradient(this['gradientButtonHover']) ??
        LinearGradient(
          begin: Alignment.topLeft,
          end: Alignment.bottomRight,
          colors: [color('secondaryDark'), primary],
        );
  }
}

ButtonStyle gradientElevatedButtonStyle(AppPalette palette) {
  const zeroRadius = BorderRadius.zero;
  const zeroShape = RoundedRectangleBorder(borderRadius: zeroRadius);

  if (palette.isFlatButtonStyle) {
    return ButtonStyle(
      elevation: WidgetStateProperty.all(0),
      shadowColor: WidgetStateProperty.all(Colors.transparent),
      surfaceTintColor: WidgetStateProperty.all(Colors.transparent),
      backgroundColor: WidgetStateProperty.resolveWith((states) {
        if (states.contains(WidgetState.disabled)) {
          return palette.textMuted.withValues(alpha: 0.25);
        }
        if (states.contains(WidgetState.pressed)) {
          return palette.primaryDark;
        }
        return palette.primary;
      }),
      foregroundColor: WidgetStateProperty.resolveWith((states) {
        if (states.contains(WidgetState.disabled)) {
          return palette.primaryContrast.withValues(alpha: 0.38);
        }
        return palette.primaryContrast;
      }),
      padding: WidgetStateProperty.all(
        const EdgeInsets.symmetric(vertical: 14, horizontal: 20),
      ),
      textStyle: WidgetStateProperty.all(
        const TextStyle(fontWeight: FontWeight.w700),
      ),
      shape: WidgetStateProperty.all(zeroShape),
    );
  }

  return ButtonStyle(
    elevation: WidgetStateProperty.all(0),
    shadowColor: WidgetStateProperty.all(Colors.transparent),
    surfaceTintColor: WidgetStateProperty.all(Colors.transparent),
    backgroundColor: WidgetStateProperty.all(Colors.transparent),
    foregroundColor: WidgetStateProperty.resolveWith((states) {
      if (states.contains(WidgetState.disabled)) {
        return palette.primaryContrast.withValues(alpha: 0.38);
      }
      return palette.primaryContrast;
    }),
    padding: WidgetStateProperty.all(
      const EdgeInsets.symmetric(vertical: 14, horizontal: 20),
    ),
    textStyle: WidgetStateProperty.all(
      const TextStyle(fontWeight: FontWeight.w700),
    ),
    shape: WidgetStateProperty.all(zeroShape),
    backgroundBuilder: (context, states, child) {
      if (states.contains(WidgetState.disabled)) {
        return DecoratedBox(
          decoration: BoxDecoration(
            color: palette.textMuted.withValues(alpha: 0.25),
            borderRadius: zeroRadius,
          ),
          child: child,
        );
      }

      final gradient = states.contains(WidgetState.pressed)
          ? palette.buttonGradientHover
          : palette.buttonGradient;

      return DecoratedBox(
        decoration: BoxDecoration(
          gradient: gradient,
          borderRadius: zeroRadius,
        ),
        child: child,
      );
    },
  );
}
