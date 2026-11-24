import { useState, useEffect, useCallback } from 'react';
import {
  Box,
  Typography,
  Button,
  IconButton,
} from '@mui/material';
import { ArrowBackIosNew, ArrowForwardIos } from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import PropTypes from 'prop-types';
import {
  HERO_CTA,
  HERO_PLACEHOLDER_LABEL,
  HERO_PORTRAIT_PLACEHOLDER_LABEL,
  normalizeAuthAds,
  resolveHeroSlides,
} from '../../theme/hero';
import { heroHeight } from '../../theme/responsive';
import { displayFont } from '../../theme/landing';
import { useLandingTheme } from '../../hooks/useLandingTheme';

const SLIDE_INTERVAL_MS = 5500;
const TRANSITION_MS = 700;

function CoverPhotoLayer({ image, showPlaceholder, compact = false, portraitSlot = false, coverFallback }) {
  const placeholderLabel = portraitSlot ? HERO_PORTRAIT_PLACEHOLDER_LABEL : HERO_PLACEHOLDER_LABEL;

  return (
    <Box
      aria-hidden
      sx={{
        position: 'absolute',
        inset: 0,
        background: coverFallback,
        backgroundImage: !showPlaceholder ? `url(${image})` : 'none',
        backgroundSize: 'cover',
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        px: compact ? 0.5 : 0,
      }}
    >
      {showPlaceholder && (
        <Typography
          variant="h4"
          component="span"
          sx={{
            color: 'rgba(255, 255, 255, 0.22)',
            fontWeight: 500,
            letterSpacing: compact ? '0.04em' : '0.18em',
            textTransform: 'uppercase',
            fontSize: compact
              ? (portraitSlot
                ? 'clamp(0.28rem, 22cqw, 0.42rem)'
                : 'clamp(0.45rem, 8cqw, 0.72rem)')
              : { xs: '0.85rem', sm: '0.95rem', md: '1.05rem' },
            lineHeight: 1.15,
            textAlign: 'center',
            wordBreak: 'break-word',
            overflow: 'hidden',
            display: '-webkit-box',
            WebkitLineClamp: portraitSlot ? 4 : 2,
            WebkitBoxOrient: 'vertical',
            userSelect: 'none',
          }}
        >
          {placeholderLabel}
        </Typography>
      )}
    </Box>
  );
}

function previewCopyLayout(orientation) {
  if (orientation === 'portrait') {
    const scale = 0.3;

    return {
      scaled: true,
      scale,
      wrapper: {
        px: 2.5,
        pb: 7,
        pt: 10,
      },
      title: {
        fontSize: '1.35rem',
        lineHeight: 1.25,
        mb: 0.5,
        WebkitLineClamp: 3,
      },
      body: {
        fontSize: '0.875rem',
        lineHeight: 1.65,
        mb: 0,
        WebkitLineClamp: 3,
      },
    };
  }

  return {
    scaled: false,
    wrapper: { px: 1, pb: 2, pt: 1 },
    title: {
      fontSize: 'clamp(0.5rem, 4cqw, 0.85rem)',
      lineHeight: 1.2,
      mb: 0.5,
    },
    body: {
      fontSize: 'clamp(0.42rem, 3cqw, 0.65rem)',
      lineHeight: 1.35,
      mb: 0.75,
      WebkitLineClamp: 2,
    },
  };
}

function SlideCopyBlock({
  slide,
  preview,
  previewCopy,
  showCta,
  onCta,
  themeColors,
}) {
  const titleSx = {
    fontFamily: preview ? undefined : displayFont,
    fontWeight: preview ? 700 : 400,
    fontSize: preview && previewCopy
      ? previewCopy.title.fontSize
      : { xs: '2.25rem', sm: '2.75rem', md: '3.5rem', lg: '4rem' },
    lineHeight: preview && previewCopy
      ? previewCopy.title.lineHeight
      : 1.12,
    letterSpacing: preview ? undefined : '0.02em',
    mb: preview && previewCopy
      ? previewCopy.title.mb
      : undefined,
    textShadow: '0 2px 12px rgba(0,0,0,0.25)',
    overflowWrap: 'break-word',
    ...(preview && previewCopy?.title?.WebkitLineClamp
      ? {
          display: '-webkit-box',
          WebkitLineClamp: previewCopy.title.WebkitLineClamp,
          WebkitBoxOrient: 'vertical',
          overflow: 'hidden',
        }
      : {}),
  };

  const bodySx = {
    mb: preview && previewCopy
      ? previewCopy.body.mb
      : { xs: 2, md: 3 },
    opacity: 0.92,
    lineHeight: preview && previewCopy
      ? previewCopy.body.lineHeight
      : 1.65,
    fontSize: preview && previewCopy
      ? previewCopy.body.fontSize
      : { xs: '0.875rem', sm: '0.95rem', md: '1.1rem' },
    textShadow: '0 1px 8px rgba(0,0,0,0.2)',
    overflowWrap: 'break-word',
    display: preview ? '-webkit-box' : 'block',
    WebkitLineClamp: preview && previewCopy
      ? previewCopy.body.WebkitLineClamp
      : 'unset',
    WebkitBoxOrient: preview ? 'vertical' : 'unset',
    overflow: preview ? 'hidden' : 'visible',
  };

  const accent = themeColors?.roseGold || '#a855f7';
  const accentLight = themeColors?.roseGoldLight || '#c084fc';

  return (
    <Box
      sx={{
        width: '100%',
        maxWidth: preview ? '100%' : { xs: '100%', sm: 560, md: 680 },
        mx: preview ? 0 : 'auto',
        color: '#fff',
        textAlign: preview ? 'left' : 'center',
        boxSizing: 'border-box',
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'column',
        alignItems: preview ? 'flex-start' : 'center',
      }}
    >
      <Typography component={preview ? 'p' : 'h1'} sx={titleSx}>
        {slide.title}
      </Typography>
      <Typography
        component="p"
        sx={{
          ...bodySx,
          maxWidth: preview ? '100%' : 520,
          mx: preview ? 0 : 'auto',
        }}
      >
        {slide.description}
      </Typography>
      <Button
        variant="contained"
        size={preview ? 'small' : 'large'}
        onClick={onCta}
        sx={{
          width: preview ? 'auto' : { xs: '100%', sm: 'auto' },
          px: preview ? 1.25 : { xs: 3.5, sm: 4.25 },
          py: preview ? 0.4 : { xs: 1.25, sm: 1.4 },
          fontSize: preview ? '0.65rem' : '0.78rem',
          letterSpacing: preview ? undefined : '0.12em',
          textTransform: preview ? undefined : 'uppercase',
          fontWeight: 600,
          borderRadius: preview ? undefined : 999,
          backgroundImage: preview
            ? undefined
            : `linear-gradient(135deg, ${accentLight} 0%, ${accent} 100%) !important`,
          backgroundColor: preview ? undefined : `${accent} !important`,
          color: '#fff !important',
          boxShadow: preview ? undefined : 'none !important',
          pointerEvents: preview ? 'none' : 'auto',
          display: showCta ? 'inline-flex' : 'none',
          '&:hover': preview ? undefined : {
            filter: 'brightness(1.08)',
            boxShadow: `0 14px 36px ${accent}55 !important`,
          },
        }}
      >
        {slide.cta?.label ?? HERO_CTA.label}
      </Button>
    </Box>
  );
}

SlideCopyBlock.propTypes = {
  slide: PropTypes.object.isRequired,
  preview: PropTypes.bool,
  previewCopy: PropTypes.object,
  showCta: PropTypes.bool,
  onCta: PropTypes.func.isRequired,
};

function useImageLoadState(image) {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [image]);

  useEffect(() => {
    if (!image) {
      setFailed(true);
      return undefined;
    }

    const img = new Image();
    img.src = image;
    img.onload = () => setFailed(false);
    img.onerror = () => setFailed(true);

    return () => {
      img.onload = null;
      img.onerror = null;
    };
  }, [image]);

  return failed;
}

function CoverPhoto({ image, portraitImage, forceOrientation, compact = false, coverFallback }) {
  const mobileImage = portraitImage?.trim() || image;
  const landscapeFailed = useImageLoadState(image);
  const portraitFailed = useImageLoadState(mobileImage);
  const showLandscapePlaceholder = !image || landscapeFailed;
  const showPortraitPlaceholder = !mobileImage || portraitFailed;

  if (forceOrientation === 'landscape') {
    return (
      <Box sx={{ position: 'absolute', inset: 0 }}>
        <CoverPhotoLayer
          image={image}
          showPlaceholder={showLandscapePlaceholder}
          compact={compact}
          coverFallback={coverFallback}
        />
      </Box>
    );
  }

  if (forceOrientation === 'portrait') {
    return (
      <Box sx={{ position: 'absolute', inset: 0 }}>
        <CoverPhotoLayer
          image={mobileImage}
          showPlaceholder={showPortraitPlaceholder}
          compact={compact}
          portraitSlot
          coverFallback={coverFallback}
        />
      </Box>
    );
  }

  return (
    <>
      <Box sx={{ display: { xs: 'none', md: 'block' }, position: 'absolute', inset: 0 }}>
        <CoverPhotoLayer
          image={image}
          showPlaceholder={showLandscapePlaceholder}
          coverFallback={coverFallback}
        />
      </Box>
      <Box sx={{ display: { xs: 'block', md: 'none' }, position: 'absolute', inset: 0 }}>
        <CoverPhotoLayer
          image={mobileImage}
          showPlaceholder={showPortraitPlaceholder}
          coverFallback={coverFallback}
        />
      </Box>
    </>
  );
}

CoverPhoto.propTypes = {
  image: PropTypes.string,
  portraitImage: PropTypes.string,
  forceOrientation: PropTypes.oneOf(['landscape', 'portrait']),
  coverFallback: PropTypes.string,
};

const PREVIEW_HEIGHT = 280;

function resolveBackgroundSlides(hero) {
  return normalizeAuthAds(hero)
    .images
    .filter((image) => Boolean(image?.trim()))
    .map((image) => ({ image }));
}

function HeroSlider({
  hero,
  legacySlides,
  preview = false,
  previewOrientation,
  mode = 'hero',
  previewHeight = PREVIEW_HEIGHT,
  autoSlide = true,
  activeIndex: controlledIndex,
  onActiveIndexChange,
  showControls = true,
}) {
  const isBackground = mode === 'background';
  const resolvedSlides = isBackground
    ? resolveBackgroundSlides(hero)
    : resolveHeroSlides(hero, legacySlides);
  const navigate = useNavigate();
  const { colors } = useLandingTheme();
  const [internalIndex, setInternalIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const pauseOnHover = !isBackground;
  const isControlled = controlledIndex !== undefined;
  const activeIndex = isControlled ? controlledIndex : internalIndex;

  const goTo = useCallback(
    (index) => {
      const next = (index + resolvedSlides.length) % resolvedSlides.length;
      if (isControlled) {
        onActiveIndexChange?.(next);
      } else {
        setInternalIndex(next);
      }
    },
    [isControlled, onActiveIndexChange, resolvedSlides.length],
  );

  const goNext = useCallback(() => goTo(activeIndex + 1), [activeIndex, goTo]);
  const goPrev = useCallback(() => goTo(activeIndex - 1), [activeIndex, goTo]);

  useEffect(() => {
    if (isControlled) return;
    setInternalIndex((index) => (
      resolvedSlides.length === 0 ? 0 : index % resolvedSlides.length
    ));
  }, [resolvedSlides.length, isControlled]);

  useEffect(() => {
    if (!autoSlide || preview || isPaused || resolvedSlides.length <= 1) return undefined;
    const timer = setInterval(goNext, SLIDE_INTERVAL_MS);
    return () => clearInterval(timer);
  }, [autoSlide, isPaused, goNext, preview, resolvedSlides.length]);

  const handleCta = (path) => {
    if (preview) return;
    if (path.includes('#')) {
      navigate(path);
      return;
    }
    navigate(path);
  };

  const showCopy = !isBackground;
  const showCta = !isBackground && !preview;
  const previewCopy = preview ? previewCopyLayout(previewOrientation) : null;
  const heroOverlay = `
    radial-gradient(ellipse 80% 60% at 50% 35%, ${colors.roseGold}33 0%, transparent 55%),
    linear-gradient(180deg, ${colors.ink}e6 0%, ${colors.ink}b8 42%, ${colors.ink}d9 100%)
  `;

  return (
    <Box
      component="section"
      aria-label={
        preview
          ? 'Slide preview'
          : (isBackground ? 'Auth slideshow' : 'Hero slideshow')
      }
      onMouseEnter={pauseOnHover ? () => setIsPaused(true) : undefined}
      onMouseLeave={pauseOnHover ? () => setIsPaused(false) : undefined}
      sx={{
        position: 'relative',
        height: isBackground ? '100%' : (preview ? (previewHeight ?? PREVIEW_HEIGHT) : heroHeight),
        width: '100%',
        maxWidth: preview ? '100%' : '100vw',
        overflow: 'hidden',
        containerType: preview ? 'inline-size' : undefined,
      }}
    >
      <Box
        sx={{
          display: 'flex',
          width: `${resolvedSlides.length * 100}%`,
          height: '100%',
          transform: `translateX(-${(activeIndex * 100) / resolvedSlides.length}%)`,
          transition: `transform ${TRANSITION_MS}ms cubic-bezier(0.4, 0, 0.2, 1)`,
        }}
      >
        {resolvedSlides.map((slide, slideIndex) => (
          <Box
            key={`slide-${slideIndex}`}
            sx={{
              position: 'relative',
              width: `${100 / resolvedSlides.length}%`,
              height: '100%',
              flexShrink: 0,
              overflow: 'hidden',
            }}
          >
            <CoverPhoto
              image={slide.image}
              portraitImage={slide.portraitImage}
              forceOrientation={preview ? previewOrientation : undefined}
              compact={preview}
              coverFallback={colors.heroSurface}
            />

            {showCopy && slideIndex === 0 && (
              <>
                <Box
                  sx={{
                    position: 'absolute',
                    inset: 0,
                    background: heroOverlay,
                  }}
                />

                {preview && previewCopy?.scaled ? (
                  <Box
                    sx={{
                      position: 'absolute',
                      inset: 0,
                      overflow: 'hidden',
                      pointerEvents: 'none',
                    }}
                  >
                    <Box
                      sx={{
                        position: 'absolute',
                        bottom: 0,
                        left: 0,
                        width: `${100 / previewCopy.scale}%`,
                        transform: `scale(${previewCopy.scale})`,
                        transformOrigin: 'bottom left',
                        boxSizing: 'border-box',
                        ...previewCopy.wrapper,
                      }}
                    >
                      <SlideCopyBlock
                        slide={slide}
                        preview={preview}
                        previewCopy={previewCopy}
                        showCta={showCta}
                        onCta={() => handleCta(slide.cta?.path ?? HERO_CTA.path)}
                        themeColors={colors}
                      />
                    </Box>
                  </Box>
                ) : (
                  <Box
                    sx={{
                      position: 'relative',
                      height: '100%',
                      display: 'flex',
                      alignItems: preview ? 'flex-end' : 'center',
                      justifyContent: preview ? 'flex-start' : 'center',
                      width: '100%',
                      maxWidth: '100%',
                      boxSizing: 'border-box',
                      zIndex: 1,
                      ...(preview && previewCopy
                        ? previewCopy.wrapper
                        : {
                            px: { xs: 2.5, sm: 3, md: 4 },
                            pb: { xs: 8, sm: 9, md: 10 },
                            pt: { xs: 10, sm: 12 },
                          }),
                    }}
                  >
                    <SlideCopyBlock
                      slide={slide}
                      preview={preview}
                      previewCopy={previewCopy}
                      showCta={showCta}
                      onCta={() => handleCta(slide.cta?.path ?? HERO_CTA.path)}
                      themeColors={colors}
                    />
                  </Box>
                )}
              </>
            )}
          </Box>
        ))}
      </Box>

      <IconButton
        aria-label="Previous slide"
        onClick={goPrev}
        size="small"
        sx={{
          display: showControls && !isBackground && resolvedSlides.length > 1 ? 'inline-flex' : 'none',
          position: 'absolute',
          left: preview ? 4 : { sm: 8, md: 24 },
          top: '50%',
          transform: 'translateY(-50%)',
          bgcolor: 'rgba(255,255,255,0.9)',
          boxShadow: 2,
          width: preview ? 28 : 40,
          height: preview ? 28 : 40,
          zIndex: 2,
          '&:hover': { bgcolor: '#fff' },
        }}
      >
        <ArrowBackIosNew sx={{ fontSize: preview ? 12 : 16 }} />
      </IconButton>

      <IconButton
        aria-label="Next slide"
        onClick={goNext}
        size="small"
        sx={{
          display: showControls && !isBackground && resolvedSlides.length > 1 ? 'inline-flex' : 'none',
          position: 'absolute',
          right: preview ? 4 : { sm: 8, md: 24 },
          top: '50%',
          transform: 'translateY(-50%)',
          bgcolor: 'rgba(255,255,255,0.9)',
          boxShadow: 2,
          width: preview ? 28 : 40,
          height: preview ? 28 : 40,
          zIndex: 2,
          '&:hover': { bgcolor: '#fff' },
        }}
      >
        <ArrowForwardIos sx={{ fontSize: preview ? 12 : 16 }} />
      </IconButton>

      {showControls && resolvedSlides.length > 1 && (
      <Box
        sx={{
          position: 'absolute',
          bottom: preview ? 8 : (isBackground ? 12 : { xs: 16, md: 24 }),
          left: '50%',
          transform: 'translateX(-50%)',
          display: 'flex',
          gap: 0.75,
          zIndex: 2,
        }}
      >
        {resolvedSlides.map((slide, index) => (
          <Box
            key={`dot-${index}`}
            component="button"
            type="button"
            aria-label={`Go to slide ${index + 1}`}
            aria-current={index === activeIndex}
            onClick={() => goTo(index)}
            sx={{
              width: index === activeIndex
                ? (preview ? 16 : (isBackground ? 18 : { xs: 20, sm: 28 }))
                : (preview ? 6 : (isBackground ? 6 : { xs: 8, sm: 10 })),
              height: preview ? 6 : (isBackground ? 6 : { xs: 8, sm: 10 }),
              borderRadius: 5,
              border: 'none',
              p: 0,
              cursor: 'pointer',
              bgcolor: '#fff',
              opacity: index === activeIndex ? 1 : 0.5,
              transition: 'width 0.3s ease, opacity 0.3s ease',
            }}
          />
        ))}
      </Box>
      )}
    </Box>
  );
}

HeroSlider.propTypes = {
  hero: PropTypes.shape({
    title: PropTypes.string,
    description: PropTypes.string,
    images: PropTypes.arrayOf(PropTypes.string),
    portraitImages: PropTypes.arrayOf(PropTypes.string),
    cta: PropTypes.shape({
      label: PropTypes.string,
      path: PropTypes.string,
    }),
  }),
  legacySlides: PropTypes.arrayOf(PropTypes.object),
  preview: PropTypes.bool,
  previewOrientation: PropTypes.oneOf(['landscape', 'portrait']),
  activeIndex: PropTypes.number,
  onActiveIndexChange: PropTypes.func,
  showControls: PropTypes.bool,
  mode: PropTypes.oneOf(['hero', 'background']),
  previewHeight: PropTypes.number,
  autoSlide: PropTypes.bool,
};

export default HeroSlider;
