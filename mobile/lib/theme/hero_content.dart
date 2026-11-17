import '../utils/image_url.dart';

class HeroSlide {
  const HeroSlide({
    this.imageUrl,
    this.title,
    this.description,
  });

  final String? imageUrl;
  final String? title;
  final String? description;

  bool get hasCopy =>
      (title?.trim().isNotEmpty ?? false) || (description?.trim().isNotEmpty ?? false);
}

class HeroContent {
  const HeroContent({
    required this.title,
    required this.description,
    required this.imageUrls,
  });

  final String title;
  final String description;
  final List<String> imageUrls;

  static const HeroContent defaults = HeroContent(
    title: 'Your headline goes here',
    description: 'Personalized aesthetic treatments in a serene, luxurious setting.',
    imageUrls: [],
  );

  factory HeroContent.fromCompanyData(Map<String, dynamic>? companyData) {
    final profile = companyData?['profile'];
    if (profile is! Map) return defaults;
    return HeroContent.fromProfile(Map<String, dynamic>.from(profile));
  }

  factory HeroContent.fromProfile(Map<String, dynamic> profile) {
    final hero = profile['hero'];
    if (hero is Map) {
      return _fromHeroMap(Map<String, dynamic>.from(hero));
    }

    final legacySlides = profile['heroSlides'];
    if (legacySlides is List && legacySlides.isNotEmpty) {
      final first = legacySlides.first;
      final images = legacySlides
          .whereType<Map>()
          .map((slide) => slide['image']?.toString().trim() ?? '')
          .toList();

      return HeroContent(
        title: _nonEmpty(
          first is Map ? first['title']?.toString() : null,
          defaults.title,
        ),
        description: _nonEmpty(
          first is Map ? first['description']?.toString() : null,
          defaults.description,
        ),
        imageUrls: _validImageUrls(images),
      );
    }

    return defaults;
  }

  static HeroContent _fromHeroMap(Map<String, dynamic> hero) {
    return HeroContent(
      title: _nonEmpty(hero['title']?.toString(), defaults.title),
      description: _nonEmpty(hero['description']?.toString(), defaults.description),
      imageUrls: _validImageUrls(_normalizeImages(hero['images'])),
    );
  }

  static String _nonEmpty(String? value, String fallback) {
    final trimmed = value?.trim() ?? '';
    return trimmed.isNotEmpty ? trimmed : fallback;
  }

  static List<String> _normalizeImages(dynamic images) {
    if (images is! List) return const [];
    return images
        .map((image) => image?.toString().trim() ?? '')
        .where((image) => image.isNotEmpty)
        .take(6)
        .toList();
  }

  static List<String> _validImageUrls(List<String> images) {
    return images
        .map(normalizeNetworkImageUrl)
        .whereType<String>()
        .toList();
  }

  /// Mirrors web `resolveHeroSlides` — copy appears on the first slide only.
  List<HeroSlide> get slides {
    if (imageUrls.isEmpty) {
      return [
        HeroSlide(
          title: title,
          description: description,
        ),
      ];
    }

    return imageUrls.asMap().entries.map((entry) {
      final isFirst = entry.key == 0;
      return HeroSlide(
        imageUrl: entry.value,
        title: isFirst ? title : null,
        description: isFirst ? description : null,
      );
    }).toList();
  }
}
