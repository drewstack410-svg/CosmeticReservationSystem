import { brand } from './brand';
import { AUTH_MAX_POSTERS } from './authLayout';

export const HERO_MIN_SLIDES = 1;
export const HERO_MAX_SLIDES = 6;

export const HERO_PLACEHOLDER_LABEL = 'Banners here';
export const HERO_PORTRAIT_PLACEHOLDER_LABEL = 'Portrait here';
export const SLIDE_BANNER_ASPECT_RATIO = '16 / 9';
export const HERO_PORTRAIT_ASPECT_RATIO = '9 / 16';
export const HERO_CTA = { label: 'Book Consultation', path: '/#contact' };

export const defaultHero = {
  title: 'Beauty, booked with ease',
  description: brand.description,
  images: [''],
  portraitImages: [''],
};

export const defaultAuthAds = {
  images: [''],
};

function normalizeImages(images) {
  if (!Array.isArray(images)) return [''];
  const list = images.map((img) => (typeof img === 'string' ? img.trim() : ''));
  if (list.length === 0) return [''];
  return list.slice(0, HERO_MAX_SLIDES);
}

function syncPortraitImages(portraitImages, landscapeImages) {
  const images = normalizeImages(landscapeImages);
  const portraits = normalizeImages(portraitImages);
  return images.map((_, index) => portraits[index] ?? '');
}

function resolveHeroTitle(value) {
  const title = String(value ?? '').trim();
  if (!title || title.toLowerCase() === 'your headline goes here') {
    return defaultHero.title;
  }
  return title;
}

/** Merge saved hero / legacy heroSlides into the canonical hero shape. */
export function normalizeHero(hero, legacySlides) {
  if (hero && typeof hero === 'object') {
    const images = normalizeImages(hero.images);
    return {
      title: resolveHeroTitle(hero.title),
      description: hero.description?.trim() || defaultHero.description,
      images,
      portraitImages: syncPortraitImages(hero.portraitImages, images),
    };
  }

  if (Array.isArray(legacySlides) && legacySlides.length) {
    const first = legacySlides[0] || {};
    const images = normalizeImages(legacySlides.map((slide) => slide?.image));
    return {
      title: first.title ?? defaultHero.title,
      description: first.description ?? defaultHero.description,
      images,
      portraitImages: images.map(() => ''),
    };
  }

  return { ...defaultHero, images: [''], portraitImages: [''] };
}

/** Build slider slides — text and button appear on the first slide only. */
export function resolveHeroSlides(hero, legacySlides) {
  const content = normalizeHero(hero, legacySlides);
  return content.images.map((image, index) => ({
    image,
    portraitImage: content.portraitImages[index] || '',
    ...(index === 0
      ? {
          title: content.title,
          description: content.description,
          cta: HERO_CTA,
        }
      : {}),
  }));
}

export function updateHeroImage(hero, index, url) {
  const current = normalizeHero(hero);
  const images = [...current.images];
  images[index] = url;
  return {
    ...current,
    images,
    portraitImages: syncPortraitImages(current.portraitImages, images),
  };
}

export function updateHeroPortraitImage(hero, index, url) {
  const current = normalizeHero(hero);
  const portraitImages = [...current.portraitImages];
  portraitImages[index] = url;
  return { ...current, portraitImages: syncPortraitImages(portraitImages, current.images) };
}

export function addHeroSlide(hero) {
  const current = normalizeHero(hero);
  if (current.images.length >= HERO_MAX_SLIDES) return current;
  return {
    ...current,
    images: [...current.images, ''],
    portraitImages: [...current.portraitImages, ''],
  };
}

export function removeHeroSlide(hero, index) {
  const current = normalizeHero(hero);
  if (current.images.length <= HERO_MIN_SLIDES) return current;
  return {
    ...current,
    images: current.images.filter((_, i) => i !== index),
    portraitImages: current.portraitImages.filter((_, i) => i !== index),
  };
}

export function updateHeroCopy(hero, patch) {
  return { ...normalizeHero(hero), ...patch };
}

/** Image-only slides for login / sign-up brand panels (shared). */
function normalizeAuthImages(images) {
  if (!Array.isArray(images)) return [''];
  const list = images.map((img) => (typeof img === 'string' ? img.trim() : ''));
  if (list.length === 0) return [''];
  return list.slice(0, AUTH_MAX_POSTERS);
}

export function normalizeAuthAds(authAds, profile = null) {
  if (authAds && typeof authAds === 'object' && Array.isArray(authAds.images)) {
    return { images: normalizeAuthImages(authAds.images) };
  }

  const legacySource = profile?.signInAds?.images?.some((img) => img?.trim())
    ? profile.signInAds
    : profile?.signUpAds;
  if (legacySource?.images) {
    return { images: normalizeAuthImages(legacySource.images) };
  }

  return { ...defaultAuthAds };
}

export function resolveAuthSlides(authAds, profile = null) {
  return normalizeAuthAds(authAds, profile).images.map((image) => ({ image }));
}

export function updateAuthAdsImage(authAds, index, url) {
  const current = normalizeAuthAds(authAds);
  const images = [...current.images];
  images[index] = url;
  return { images };
}

export function addAuthSlide(authAds) {
  const current = normalizeAuthAds(authAds);
  if (current.images.length >= AUTH_MAX_POSTERS) return current;
  return { images: [...current.images, ''] };
}

export function removeAuthSlide(authAds, index) {
  const current = normalizeAuthAds(authAds);
  if (current.images.length <= HERO_MIN_SLIDES) return current;
  return { images: current.images.filter((_, i) => i !== index) };
}
