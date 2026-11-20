import 'package:flutter/material.dart';
import 'package:provider/provider.dart';

import '../providers/theme_provider.dart';
import '../theme/app_palette.dart';

/// Logo from the saved company profile (theme settings), with avatar fallback.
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

  String _initials(String name) {
    final parts = name.trim().split(RegExp(r'\s+')).where((p) => p.isNotEmpty).toList();
    if (parts.isEmpty) return 'C';
    if (parts.length == 1) {
      return parts.first.substring(0, parts.first.length >= 2 ? 2 : 1).toUpperCase();
    }
    final a = parts[0].isNotEmpty ? parts[0][0] : '';
    final b = parts[1].isNotEmpty ? parts[1][0] : '';
    return ('$a$b').toUpperCase();
  }

  @override
  Widget build(BuildContext context) {
    final company = context.watch<ThemeProvider>().company;
    final displayWordmark = showWordmark ?? company.showWordmark;
    final logoUrl = company.logoUrl;
    final avatarSize = height;

    return Align(
      alignment: alignment,
      child: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.center,
        children: [
          SizedBox(
            height: avatarSize,
            width: avatarSize,
            child: logoUrl != null
                ? ClipOval(
                    child: Image.network(
                      logoUrl,
                      height: avatarSize,
                      width: avatarSize,
                      fit: BoxFit.cover,
                      errorBuilder: (_, __, ___) => _avatar(company.companyName, avatarSize),
                    ),
                  )
                : _avatar(company.companyName, avatarSize),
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

  Widget _avatar(String companyName, double size) {
    return CircleAvatar(
      radius: size / 2,
      backgroundColor: livePalette.primary,
      foregroundColor: livePalette.primaryContrast,
      child: Text(
        _initials(companyName),
        style: TextStyle(
          fontSize: size * 0.32,
          fontWeight: FontWeight.w700,
          color: livePalette.primaryContrast,
        ),
      ),
    );
  }
}
