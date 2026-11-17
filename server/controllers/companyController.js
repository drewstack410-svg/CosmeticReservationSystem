/**
 * Company profile controller
 */

const companyModel = require('../models/company');

const PROFILE_KEYS = [
  'companyName',
  'tagline',
  'ourStory',
  'mission',
  'vision',
  'logoSrc',
  'logoAlt',
  'showWordmark',
  'email',
  'phone',
  'address',
  'city',
  'hours',
  'mapEmbedUrl',
  'directionsUrl',
  'facebookUrl',
  'twitterUrl',
  'tiktokUrl',
  'instagramUrl',
  'vipFee',
];

function sanitizeHero(hero) {
  if (!hero || typeof hero !== 'object') return null;
  const title = typeof hero.title === 'string' ? hero.title.trim() : '';
  const description = typeof hero.description === 'string' ? hero.description.trim() : '';
  const images = Array.isArray(hero.images)
    ? hero.images
      .slice(0, 6)
      .map((image) => (typeof image === 'string' ? image.trim() : ''))
    : [];
  const portraitImages = Array.isArray(hero.portraitImages)
    ? hero.portraitImages
      .slice(0, 6)
      .map((image) => (typeof image === 'string' ? image.trim() : ''))
    : [];
  const normalizedImages = images.length ? images : [''];
  const normalizedPortraitImages = normalizedImages.map((_, index) => portraitImages[index] ?? '');

  if (!title || !description) return null;

  return {
    title,
    description,
    images: normalizedImages,
    portraitImages: normalizedPortraitImages,
  };
}

function sanitizeAuthAds(authAds) {
  if (!authAds || typeof authAds !== 'object') return null;
  const images = Array.isArray(authAds.images)
    ? authAds.images
      .slice(0, 6)
      .map((image) => (typeof image === 'string' ? image.trim() : ''))
    : [];

  return {
    images: images.length ? images : [''],
  };
}

const RICH_TEXT_KEYS = new Set(['ourStory', 'mission', 'vision']);
const OPTIONAL_URL_KEYS = new Set([
  'facebookUrl',
  'twitterUrl',
  'tiktokUrl',
  'instagramUrl',
]);

function sanitizeRichTextField(value) {
  if (typeof value !== 'string') return '';
  return value
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
    .replace(/\son\w+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .trim();
}

function sanitizeLandingSection(section, allowedKeys) {
  if (!section || typeof section !== 'object') return null;
  const out = {};
  allowedKeys.forEach((key) => {
    if (typeof section[key] !== 'string') return;
    const trimmed = section[key].trim();
    if (trimmed) out[key] = trimmed;
  });
  return Object.keys(out).length ? out : null;
}

/** Persist landing-page copy (services title, about, CTA, etc.). */
function sanitizeLanding(landing) {
  if (!landing || typeof landing !== 'object') return null;
  const out = {};

  if (typeof landing.storyImage === 'string' && landing.storyImage.trim()) {
    out.storyImage = landing.storyImage.trim();
  }

  const servicesSection = sanitizeLandingSection(landing.servicesSection, [
    'eyebrow',
    'title',
    'subtitle',
  ]);
  if (servicesSection) out.servicesSection = servicesSection;

  const aboutSection = sanitizeLandingSection(landing.aboutSection, [
    'eyebrow',
    'title',
    'subtitle',
  ]);
  if (aboutSection) out.aboutSection = aboutSection;

  const teamSection = sanitizeLandingSection(landing.teamSection, [
    'eyebrow',
    'title',
    'subtitle',
  ]);
  if (teamSection) out.teamSection = teamSection;

  const reviewsSection = sanitizeLandingSection(landing.reviewsSection, [
    'eyebrow',
    'title',
    'subtitle',
  ]);
  if (reviewsSection) out.reviewsSection = reviewsSection;

  const ctaSection = sanitizeLandingSection(landing.ctaSection, [
    'title',
    'subtitle',
    'buttonLabel',
  ]);
  if (ctaSection) out.ctaSection = ctaSection;

  const contactSection = sanitizeLandingSection(landing.contactSection, [
    'eyebrow',
    'title',
    'subtitle',
  ]);
  if (contactSection) out.contactSection = contactSection;

  return Object.keys(out).length ? out : null;
}

function sanitizeProfile(input) {
  if (!input || typeof input !== 'object') return null;
  const profile = {};
  PROFILE_KEYS.forEach((key) => {
    if (input[key] === undefined || input[key] === null) return;
    if (key === 'vipFee') {
      const amount = Number(input[key]);
      if (Number.isFinite(amount) && amount >= 0) {
        profile.vipFee = Math.round(amount * 100) / 100;
      }
      return;
    }
    if (typeof input[key] === 'boolean') {
      profile[key] = input[key];
      return;
    }
    if (OPTIONAL_URL_KEYS.has(key) && typeof input[key] === 'string') {
      profile[key] = input[key].trim();
      return;
    }
    if (typeof input[key] === 'string' && input[key].trim()) {
      profile[key] = RICH_TEXT_KEYS.has(key)
        ? sanitizeRichTextField(input[key])
        : input[key].trim();
    }
  });
  const hero = sanitizeHero(input.hero);
  if (hero) {
    profile.hero = hero;
  }
  const authAds = sanitizeAuthAds(input.authAds);
  if (authAds) {
    profile.authAds = authAds;
  }
  const landing = sanitizeLanding(input.landing);
  if (landing) {
    profile.landing = landing;
  }
  return Object.keys(profile).length ? profile : null;
}

async function getCompany(req, res) {
  try {
    const company = await companyModel.findDefault();
    if (!company?.profile) {
      return res.json({ success: true, data: null });
    }
    res.json({ success: true, data: company });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
}

async function saveCompany(req, res) {
  try {
    const profile = sanitizeProfile(req.body?.profile);
    if (!profile) {
      return res.status(400).json({ success: false, error: 'profile object with valid values is required' });
    }

    const company = await companyModel.saveDefault({
      profile,
      updatedBy: req.body?.updatedBy || null,
    });

    res.json({ success: true, data: company });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
}

async function resetCompany(req, res) {
  try {
    const deleted = await companyModel.removeDefault();
    res.json({
      success: true,
      message: deleted ? 'Company profile reset to defaults' : 'No saved company profile found',
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
}

module.exports = {
  getCompany,
  saveCompany,
  resetCompany,
  PROFILE_KEYS,
};
