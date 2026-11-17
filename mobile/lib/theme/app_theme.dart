import 'package:flutter/material.dart';

import 'app_gradients.dart';
import 'app_palette.dart';

ThemeData buildAppTheme([AppPalette? palette]) {
  final p = palette ?? livePalette;
  const zeroRadius = BorderRadius.zero;
  const zeroShape = RoundedRectangleBorder(borderRadius: zeroRadius);

  final colorScheme = ColorScheme.light(
    primary: p.primary,
    onPrimary: p.primaryContrast,
    secondary: p.secondary,
    surface: p.paper,
    onSurface: p.text,
    error: p.error,
  );

  return ThemeData(
    useMaterial3: true,
    brightness: Brightness.light,
    scaffoldBackgroundColor: p.background,
    colorScheme: colorScheme,
    dividerColor: p.border,
    progressIndicatorTheme: ProgressIndicatorThemeData(color: p.primary),
    appBarTheme: AppBarTheme(
      backgroundColor: p.navbarBackground,
      foregroundColor: p.navbarText,
      elevation: 0,
      scrolledUnderElevation: 0,
      surfaceTintColor: Colors.transparent,
      titleTextStyle: TextStyle(
        color: p.navbarText,
        fontSize: 20,
        fontWeight: FontWeight.w700,
      ),
      iconTheme: IconThemeData(color: p.navbarText),
    ),
    cardTheme: CardThemeData(
      color: p.paper,
      elevation: 0,
      shape: RoundedRectangleBorder(
        borderRadius: zeroRadius,
        side: BorderSide(color: p.border),
      ),
    ),
    inputDecorationTheme: InputDecorationTheme(
      filled: true,
      fillColor: p.paper,
      border: OutlineInputBorder(
        borderRadius: zeroRadius,
        borderSide: BorderSide(color: p.border),
      ),
      enabledBorder: OutlineInputBorder(
        borderRadius: zeroRadius,
        borderSide: BorderSide(color: p.border),
      ),
      focusedBorder: OutlineInputBorder(
        borderRadius: zeroRadius,
        borderSide: BorderSide(color: p.primary, width: 2),
      ),
      errorBorder: OutlineInputBorder(
        borderRadius: zeroRadius,
        borderSide: BorderSide(color: p.error),
      ),
      focusedErrorBorder: OutlineInputBorder(
        borderRadius: zeroRadius,
        borderSide: BorderSide(color: p.error, width: 2),
      ),
      disabledBorder: OutlineInputBorder(
        borderRadius: zeroRadius,
        borderSide: BorderSide(color: p.border),
      ),
      labelStyle: TextStyle(color: p.text),
      hintStyle: TextStyle(color: p.textMuted),
    ),
    elevatedButtonTheme: ElevatedButtonThemeData(
      style: gradientElevatedButtonStyle(p),
    ),
    filledButtonTheme: FilledButtonThemeData(
      style: gradientElevatedButtonStyle(p),
    ),
    outlinedButtonTheme: OutlinedButtonThemeData(
      style: OutlinedButton.styleFrom(
        foregroundColor: p.text,
        side: BorderSide(color: p.border),
        padding: const EdgeInsets.symmetric(vertical: 14, horizontal: 20),
        shape: zeroShape,
        textStyle: const TextStyle(fontWeight: FontWeight.w600),
      ),
    ),
    textButtonTheme: TextButtonThemeData(
      style: TextButton.styleFrom(
        foregroundColor: p.primary,
        shape: zeroShape,
        textStyle: const TextStyle(fontWeight: FontWeight.w600),
      ),
    ),
    chipTheme: ChipThemeData(
      side: BorderSide(color: p.primary),
      labelStyle: TextStyle(color: p.primary, fontWeight: FontWeight.w600),
      backgroundColor: p.primary.withValues(alpha: 0.08),
      shape: zeroShape,
    ),
    bottomNavigationBarTheme: BottomNavigationBarThemeData(
      backgroundColor: p.footerBackground,
      selectedItemColor: p.footerLinkHover,
      unselectedItemColor: p.footerTextMuted,
      type: BottomNavigationBarType.fixed,
      elevation: 8,
    ),
    drawerTheme: DrawerThemeData(
      backgroundColor: p.navbarBackground,
      surfaceTintColor: Colors.transparent,
    ),
    checkboxTheme: CheckboxThemeData(
      fillColor: WidgetStateProperty.resolveWith((states) {
        if (states.contains(WidgetState.selected)) return p.primary;
        return Colors.transparent;
      }),
    ),
    radioTheme: RadioThemeData(
      fillColor: WidgetStateProperty.resolveWith((states) {
        if (states.contains(WidgetState.selected)) return p.primary;
        return p.textMuted;
      }),
    ),
    switchTheme: SwitchThemeData(
      thumbColor: WidgetStateProperty.resolveWith((states) {
        if (states.contains(WidgetState.selected)) return p.primaryContrast;
        return p.paper;
      }),
      trackColor: WidgetStateProperty.resolveWith((states) {
        if (states.contains(WidgetState.selected)) return p.primary;
        return p.border;
      }),
    ),
    snackBarTheme: SnackBarThemeData(
      backgroundColor: p.ink,
      contentTextStyle: TextStyle(color: p.onInk),
    ),
    dialogTheme: DialogThemeData(
      backgroundColor: p.paper,
      surfaceTintColor: Colors.transparent,
      shape: zeroShape,
    ),
  );
}
