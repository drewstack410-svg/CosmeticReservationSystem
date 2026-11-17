import 'package:flutter/material.dart';

import '../api/company_api.dart';
import '../api/theme_api.dart';
import '../theme/app_palette.dart';
import '../theme/app_theme.dart';
import '../theme/company_profile.dart';

/// Loads palette and company branding from the server and applies them app-wide.
/// Mirrors `client/src/contexts/ThemePaletteProvider.jsx` + `CompanyProvider.jsx`.
class ThemeProvider extends ChangeNotifier {
  bool _ready = false;
  ThemeData _themeData = buildAppTheme();
  CompanyProfile _company = CompanyProfile.defaults;

  bool get isReady => _ready;
  ThemeData get themeData => _themeData;
  AppPalette get palette => livePalette;
  CompanyProfile get company => _company;

  Future<void> loadTheme() async {
    Map<String, dynamic>? themeData;
    Map<String, dynamic>? companyData;

    try {
      themeData = await fetchTheme();
    } catch (error) {
      debugPrint('Using default palette: $error');
    }

    try {
      companyData = await fetchCompany();
    } catch (error) {
      debugPrint('Using default company profile: $error');
    }

    try {
      final overrides = themeData?['palette'];
      syncThemePalette(
        overrides is Map<String, dynamic> ? overrides : null,
      );
    } catch (error) {
      debugPrint('Palette sync failed: $error');
      syncThemePalette(null);
    }

    final profile = companyData?['profile'];
    _company = CompanyProfile.fromMap(
      profile is Map<String, dynamic> ? profile : null,
    );

    _themeData = buildAppTheme(livePalette);
    _ready = true;
    notifyListeners();
  }

  /// Call after saving theme on the server to refresh local palette and branding.
  Future<void> refreshTheme() async {
    _ready = false;
    notifyListeners();
    await loadTheme();
  }
}
