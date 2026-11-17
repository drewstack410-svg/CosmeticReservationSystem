import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../providers/theme_provider.dart';
import '../theme/app_palette.dart';

/// Logo from the saved company profile (theme settings), with bundled fallback.
class BrandLogo extends StatelessWidget {
  const BrandLogo({
    super.key,
    this.height = 120,
    this.showWordmark,
    this.alignment = Alignment.center,
  });

  final double height;
  final bool? showWordmark;
  final Alignment alignment;

  static const _fallbackAsset = 'assets/images/luxallure-logo_transparent.png';

  @override
  Widget build(BuildContext context) {
    final company = context.watch<ThemeProvider>().company;
    final displayWordmark = showWordmark ?? company.showWordmark;
    final logoUrl = company.logoUrl;

    return Align(
      alignment: alignment,
      child: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.center,
        children: [
          SizedBox(
            height: height,
            child: logoUrl != null
                ? Image.network(
                    logoUrl,
                    height: height,
                    fit: BoxFit.contain,
                    errorBuilder: (_, __, ___) => _fallbackImage(height),
                  )
                : _fallbackImage(height),
          ),
          if (displayWordmark) ...[
            const SizedBox(height: 12),
            Text(
              company.companyName,
              textAlign: TextAlign.center,
              style: TextStyle(
                fontSize: height * 0.16,
                fontWeight: FontWeight.w600,
                letterSpacing: 0.5,
                color: livePalette.text,
              ),
            ),
          ],
        ],
      ),
    );
  }

  Widget _fallbackImage(double height) {
    return Image.asset(
      _fallbackAsset,
      height: height,
      fit: BoxFit.contain,
      errorBuilder: (_, __, ___) => Icon(
        Icons.spa_outlined,
        size: height * 0.6,
        color: livePalette.primary,
      ),
    );
  }
}
