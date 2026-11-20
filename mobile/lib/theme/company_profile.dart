import '../utils/image_url.dart';

const _placeholderNames = {
  'your app name',
  'app logo placeholder',
  'pose aesthetic clinic',
};

/// Company branding — mirrors `client/src/theme/company.js` defaults.
class CompanyProfile {
  const CompanyProfile({
    required this.companyName,
    this.logoSrc,
    required this.logoAlt,
    required this.showWordmark,
  });

  final String companyName;
  final String? logoSrc;
  final String logoAlt;
  final bool showWordmark;

  static const CompanyProfile defaults = CompanyProfile(
    companyName: 'Cosmetic Reservation System',
    logoSrc: null,
    logoAlt: 'Cosmetic Reservation System avatar',
    showWordmark: true,
  );

  /// Remote logo URL when [logoSrc] is a valid http/https URL.
  String? get logoUrl => normalizeNetworkImageUrl(logoSrc);

  factory CompanyProfile.fromMap(Map<String, dynamic>? profile) {
    if (profile == null) return defaults;

    var companyName = profile['companyName']?.toString().trim() ?? '';
    if (companyName.isEmpty ||
        _placeholderNames.contains(companyName.toLowerCase())) {
      companyName = defaults.companyName;
    }

    final rawLogoSrc = profile['logoSrc']?.toString().trim();
    final logoSrc = rawLogoSrc != null &&
            rawLogoSrc.isNotEmpty &&
            rawLogoSrc != '/logo.svg'
        ? rawLogoSrc
        : null;

    var logoAlt = profile['logoAlt']?.toString().trim() ?? '';
    if (logoAlt.isEmpty ||
        _placeholderNames.contains(logoAlt.toLowerCase()) ||
        logoAlt.toLowerCase().contains('pose aesthetic clinic')) {
      logoAlt = '$companyName avatar';
    }

    final showWordmark = profile['showWordmark'] is bool
        ? profile['showWordmark'] as bool
        : defaults.showWordmark;

    return CompanyProfile(
      companyName: companyName,
      logoSrc: logoSrc,
      logoAlt: logoAlt,
      showWordmark: showWordmark,
    );
  }
}
