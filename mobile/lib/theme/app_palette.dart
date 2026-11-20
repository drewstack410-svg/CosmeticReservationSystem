import 'package:flutter/material.dart';

/// Default palette — mirrors `client/src/theme/colors.js`.
const Map<String, String> defaultPaletteValues = {
  'primary': '#a855f7',
  'primaryLight': '#c084fc',
  'primaryDark': '#9333ea',
  'primaryContrast': '#ffffff',
  'secondary': '#00b4d8',
  'secondaryLight': '#00d2ff',
  'secondaryDark': '#0096c7',
  'secondaryContrast': '#ffffff',
  'background': '#ffffff',
  'backgroundAlt': '#f8f5ff',
  'paper': '#ffffff',
  'text': '#1a1a2e',
  'textMuted': '#64748b',
  'ink': '#0b0d17',
  'inkSoft': '#12141f',
  'onInk': '#ffffff',
  'onInkMuted': '#94a3b8',
  'onInkHeading': '#e2e8f0',
  'border': '#e2e8f0',
  'borderHover': '#cbd5e1',
  'borderOnInk': 'rgba(148, 163, 184, 0.2)',
  'overlay': 'rgba(255, 255, 255, 0.08)',
  'navHover': 'rgba(168, 85, 247, 0.08)',
  'linkHover': '#c084fc',
  'error': '#ef4444',
  'success': '#10b981',
  'warning': '#f59e0b',
  'info': '#00b4d8',
  'buttonStyle': 'gradient',
  'gradientButton':
      'linear-gradient(135deg, #00d2ff 0%, #a855f7 100%)',
  'gradientButtonHover':
      'linear-gradient(135deg, #00b4d8 0%, #9333ea 100%)',
  'gradientHero':
      'linear-gradient(180deg, #0b0d17 0%, #12141f 55%, #0b0d17 100%)',
  'gradientFooter':
      'linear-gradient(160deg, #0b0d17 0%, #12141f 55%, #1a1a2e 100%)',
  'gradientAccent':
      'linear-gradient(160deg, #0b0d17 0%, #12141f 100%)',
  'gradientGlow':
      'radial-gradient(circle at 85% 20%, rgba(168, 85, 247, 0.14) 0%, transparent 50%)',
  'navbarBackground': 'rgba(255, 255, 255, 0.92)',
  'navbarBorder': '#e2e8f0',
  'navbarText': '#1a1a2e',
  'navbarTextActive': '#a855f7',
  'navbarDrawerHeader': 'rgba(255, 255, 255, 0.92)',
  'footerBackground': '#0b0d17',
  'footerText': '#ffffff',
  'footerHeading': '#e2e8f0',
  'footerTextMuted': '#94a3b8',
  'footerLinkHover': '#c084fc',
  'footerBorder': 'rgba(148, 163, 184, 0.2)',
  'footerIcon': '#a855f7',
};

/// Live palette — updated when theme loads from the server (same pattern as web).
AppPalette livePalette = AppPalette.defaults();

Color parseThemeColor(String input) {
  final value = input.trim();

  if (value.startsWith('#')) {
    var hex = value.substring(1);
    if (hex.length == 3) {
      hex = hex.split('').map((char) => '$char$char').join();
    }
    if (hex.length == 6) {
      hex = 'FF$hex';
    }
    return Color(int.parse(hex, radix: 16));
  }

  final rgbaMatch = RegExp(r'rgba?\(([^)]+)\)').firstMatch(value);
  if (rgbaMatch != null) {
    final parts = rgbaMatch.group(1)!.split(',').map((part) => part.trim()).toList();
    final r = int.parse(parts[0]);
    final g = int.parse(parts[1]);
    final b = int.parse(parts[2]);
    final alpha = parts.length > 3 ? (double.parse(parts[3]) * 255).round() : 255;
    return Color.fromARGB(alpha, r, g, b);
  }

  return const Color(0xFF1A1A2E);
}

class AppPalette {
  const AppPalette(this.values);

  factory AppPalette.defaults() => AppPalette(Map<String, String>.from(defaultPaletteValues));

  factory AppPalette.fromOverrides(Map<String, dynamic>? overrides) {
    final merged = Map<String, String>.from(defaultPaletteValues);
    overrides?.forEach((key, value) {
      if (value is String && value.trim().isNotEmpty && merged.containsKey(key)) {
        merged[key] = value.trim();
      }
    });
    return AppPalette(merged);
  }

  final Map<String, String> values;

  String operator [](String key) => values[key] ?? defaultPaletteValues[key] ?? '';

  Color color(String key) => parseThemeColor(this[key]);

  Color get primary => color('primary');
  Color get primaryLight => color('primaryLight');
  Color get primaryDark => color('primaryDark');
  Color get primaryContrast => color('primaryContrast');
  Color get secondary => color('secondary');
  Color get background => color('background');
  Color get backgroundAlt => color('backgroundAlt');
  Color get paper => color('paper');
  Color get text => color('text');
  Color get textMuted => color('textMuted');
  Color get ink => color('ink');
  Color get inkSoft => color('inkSoft');
  Color get onInk => color('onInk');
  Color get onInkMuted => color('onInkMuted');
  Color get onInkHeading => color('onInkHeading');
  Color get border => color('border');
  Color get navHover => color('navHover');
  Color get linkHover => color('linkHover');
  Color get error => color('error');
  Color get success => color('success');
  Color get warning => color('warning');
  Color get info => color('info');
  Color get navbarBackground => color('navbarBackground');
  Color get navbarBorder => color('navbarBorder');
  Color get navbarText => color('navbarText');
  Color get navbarTextActive => color('navbarTextActive');
  Color get navbarDrawerHeader => color('navbarDrawerHeader');
  Color get footerBackground => color('footerBackground');
  Color get footerText => color('footerText');
  Color get footerHeading => color('footerHeading');
  Color get footerTextMuted => color('footerTextMuted');
  Color get footerLinkHover => color('footerLinkHover');
  Color get footerBorder => color('footerBorder');
  Color get footerIcon => color('footerIcon');

  String get buttonStyle => this['buttonStyle'];

  bool get isFlatButtonStyle => buttonStyle == 'flat';
}

/// Merge API overrides onto defaults and update [livePalette].
AppPalette syncThemePalette(Map<String, dynamic>? overrides) {
  livePalette = AppPalette.fromOverrides(overrides);
  return livePalette;
}
