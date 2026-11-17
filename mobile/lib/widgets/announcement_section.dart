import 'dart:async';

import 'package:flutter/material.dart';

import '../api/company_api.dart';
import '../config/api_client.dart';
import '../theme/app_palette.dart';
import '../theme/hero_content.dart';
import 'skeletons/skeleton_bone.dart';

class AnnouncementSection extends StatefulWidget {
  const AnnouncementSection({super.key});

  @override
  State<AnnouncementSection> createState() => _AnnouncementSectionState();
}

class _AnnouncementSectionState extends State<AnnouncementSection> {
  late Future<HeroContent> _heroFuture;
  final PageController _pageController = PageController();
  Timer? _autoSlideTimer;
  int _currentPage = 0;
  bool _autoSlideStarted = false;

  static const Duration _slideInterval = Duration(milliseconds: 5500);

  @override
  void initState() {
    super.initState();
    _heroFuture = _loadHero();
  }

  @override
  void dispose() {
    _autoSlideTimer?.cancel();
    _pageController.dispose();
    super.dispose();
  }

  Future<HeroContent> _loadHero() async {
    final company = await fetchCompany();
    return HeroContent.fromCompanyData(company);
  }

  void _startAutoSlide(int slideCount) {
    _autoSlideTimer?.cancel();
    if (slideCount <= 1) return;

    _autoSlideTimer = Timer.periodic(_slideInterval, (_) {
      if (!_pageController.hasClients) return;
      final nextPage = (_currentPage + 1) % slideCount;
      _pageController.animateToPage(
        nextPage,
        duration: const Duration(milliseconds: 700),
        curve: Curves.easeOutCubic,
      );
    });
  }

  double _heroHeight(BuildContext context) {
    final width = MediaQuery.sizeOf(context).width;
    return (width * 0.38).clamp(128.0, 152.0);
  }

  @override
  Widget build(BuildContext context) {
    final heroHeight = _heroHeight(context);

    return FutureBuilder<HeroContent>(
      future: _heroFuture,
      builder: (context, snapshot) {
        if (snapshot.connectionState == ConnectionState.waiting) {
          return _HeroAnnouncementSkeleton(height: heroHeight);
        }

        if (snapshot.hasError) {
          return SizedBox(
            height: heroHeight,
            width: double.infinity,
            child: ColoredBox(
              color: livePalette.backgroundAlt,
              child: Center(
                child: Padding(
                  padding: const EdgeInsets.all(24),
                  child: Text(
                    snapshot.error is ApiException
                        ? (snapshot.error as ApiException).message
                        : 'Failed to load featured content.',
                    textAlign: TextAlign.center,
                    style: TextStyle(color: livePalette.error),
                  ),
                ),
              ),
            ),
          );
        }

        final hero = snapshot.data ?? HeroContent.defaults;
        final slides = hero.slides;
        final hasMultipleSlides = slides.length > 1;

        if (hasMultipleSlides && !_autoSlideStarted) {
          _autoSlideStarted = true;
          WidgetsBinding.instance.addPostFrameCallback((_) {
            if (mounted) _startAutoSlide(slides.length);
          });
        } else if (!hasMultipleSlides) {
          _autoSlideTimer?.cancel();
        }

        return SizedBox(
          height: heroHeight,
          width: double.infinity,
          child: Stack(
            fit: StackFit.expand,
            children: [
              PageView.builder(
                controller: _pageController,
                itemCount: slides.length,
                onPageChanged: (index) => setState(() => _currentPage = index),
                itemBuilder: (context, index) => _HeroSlideView(
                  slide: slides[index],
                  copyBottomPadding: hasMultipleSlides ? 28 : 14,
                  showOverlay: index == 0,
                ),
              ),
              if (hasMultipleSlides)
                Positioned(
                  left: 0,
                  right: 0,
                  bottom: 10,
                  child: Row(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: List.generate(slides.length, (index) {
                      final active = index == _currentPage;
                      final useLightDots = _currentPage == 0;
                      return AnimatedContainer(
                        duration: const Duration(milliseconds: 250),
                        margin: const EdgeInsets.symmetric(horizontal: 3),
                        width: active ? 16 : 6,
                        height: 6,
                        decoration: BoxDecoration(
                          color: active
                              ? (useLightDots
                                  ? livePalette.onInk
                                  : livePalette.primary)
                              : (useLightDots
                                  ? livePalette.onInkMuted
                                  : livePalette.textMuted
                                      .withValues(alpha: 0.45)),
                          borderRadius: BorderRadius.circular(8),
                        ),
                      );
                    }),
                  ),
                ),
            ],
          ),
        );
      },
    );
  }
}

class _HeroSlideView extends StatelessWidget {
  const _HeroSlideView({
    required this.slide,
    required this.copyBottomPadding,
    required this.showOverlay,
  });

  final HeroSlide slide;
  final double copyBottomPadding;
  final bool showOverlay;

  @override
  Widget build(BuildContext context) {
    final imageUrl = slide.imageUrl;

    return ColoredBox(
      color: livePalette.paper,
      child: Stack(
        fit: StackFit.expand,
        children: [
          if (imageUrl != null)
            Image.network(
              imageUrl,
              fit: BoxFit.contain,
              width: double.infinity,
              height: double.infinity,
              errorBuilder: (context, error, stackTrace) => _HeroImageFallback(
                showOverlay: showOverlay,
              ),
            )
          else
            _HeroImageFallback(showOverlay: showOverlay),
          if (showOverlay)
            DecoratedBox(
              decoration: BoxDecoration(
                gradient: LinearGradient(
                  begin: Alignment.topCenter,
                  end: Alignment.bottomCenter,
                  colors: [
                    livePalette.ink.withValues(alpha: 0.18),
                    livePalette.ink.withValues(alpha: 0.35),
                    livePalette.ink.withValues(alpha: 0.72),
                  ],
                  stops: const [0.0, 0.45, 1.0],
                ),
              ),
            ),
          if (slide.hasCopy)
            Positioned(
              left: 16,
              right: 16,
              bottom: copyBottomPadding,
              child: _HeroCopyBlock(slide: slide),
            ),
        ],
      ),
    );
  }
}

class _HeroCopyBlock extends StatelessWidget {
  const _HeroCopyBlock({required this.slide});

  final HeroSlide slide;

  @override
  Widget build(BuildContext context) {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      mainAxisSize: MainAxisSize.min,
      children: [
        if (slide.title?.trim().isNotEmpty ?? false)
          Text(
            slide.title!.trim(),
            maxLines: 2,
            overflow: TextOverflow.ellipsis,
            style: TextStyle(
              color: livePalette.onInk,
              fontSize: 17,
              fontWeight: FontWeight.w500,
              height: 1.15,
              letterSpacing: 0.1,
              shadows: [
                Shadow(
                  color: livePalette.ink.withValues(alpha: 0.25),
                  blurRadius: 12,
                  offset: const Offset(0, 2),
                ),
              ],
            ),
          ),
        if (slide.description?.trim().isNotEmpty ?? false) ...[
          const SizedBox(height: 4),
          Text(
            slide.description!.trim(),
            maxLines: 2,
            overflow: TextOverflow.ellipsis,
            style: TextStyle(
              color: livePalette.onInk.withValues(alpha: 0.9),
              fontSize: 11,
              height: 1.35,
              shadows: [
                Shadow(
                  color: livePalette.ink.withValues(alpha: 0.2),
                  blurRadius: 8,
                  offset: const Offset(0, 1),
                ),
              ],
            ),
          ),
        ],
      ],
    );
  }
}

class _HeroImageFallback extends StatelessWidget {
  const _HeroImageFallback({this.showOverlay = true});

  final bool showOverlay;

  @override
  Widget build(BuildContext context) {
    return ColoredBox(
      color: showOverlay ? livePalette.ink : livePalette.backgroundAlt,
      child: Center(
        child: Icon(
          Icons.image_outlined,
          size: 36,
          color: showOverlay
              ? livePalette.onInkMuted
              : livePalette.textMuted.withValues(alpha: 0.45),
        ),
      ),
    );
  }
}

class _HeroAnnouncementSkeleton extends StatelessWidget {
  const _HeroAnnouncementSkeleton({required this.height});

  final double height;

  @override
  Widget build(BuildContext context) {
    return SkeletonScope(
      child: SizedBox(
        height: height,
        width: double.infinity,
        child: Stack(
          fit: StackFit.expand,
          children: [
            const SkeletonBone(height: double.infinity),
            Positioned(
              left: 16,
              right: 16,
              bottom: 14,
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: const [
                  SkeletonBone(width: 160, height: 16),
                  SizedBox(height: 5),
                  SkeletonBone(width: double.infinity, height: 10),
                  SizedBox(height: 4),
                  SkeletonBone(width: 200, height: 10),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }
}
