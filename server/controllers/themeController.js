/**
 * Theme controller — app-wide palette in Firestore `theme` collection
 */

const themeModel = require('../models/theme');

const PALETTE_KEYS = [
  'primary',
  'primaryLight',
  'primaryDark',
  'primaryContrast',
  'secondary',
  'secondaryLight',
  'secondaryDark',
  'secondaryContrast',
  'background',
  'backgroundAlt',
  'paper',
  'text',
  'textMuted',
  'ink',
  'inkSoft',
  'onInk',
  'onInkMuted',
  'onInkHeading',
  'border',
  'borderHover',
  'borderOnInk',
  'overlay',
  'navHover',
  'linkHover',
  'error',
  'success',
  'warning',
  'info',
  'gradientButton',
  'gradientButtonHover',
  'buttonStyle',
  'gradientHero',
  'gradientFooter',
  'gradientAccent',
  'gradientGlow',
  'navbarBackground',
  'navbarBorder',
  'navbarText',
  'navbarTextActive',
  'navbarDrawerHeader',
  'footerBackground',
  'footerText',
  'footerHeading',
  'footerTextMuted',
  'footerLinkHover',
  'footerBorder',
  'footerIcon',
];

function sanitizePalette(input) {
  if (!input || typeof input !== 'object') return null;
  const palette = {};
  PALETTE_KEYS.forEach((key) => {
    if (typeof input[key] === 'string' && input[key].trim()) {
      palette[key] = input[key].trim();
    }
  });
  return Object.keys(palette).length ? palette : null;
}

/**
 * GET /api/theme
 */
async function getTheme(req, res) {
  try {
    const theme = await themeModel.findDefault();
    if (!theme?.palette) {
      return res.json({ success: true, data: null });
    }
    res.json({ success: true, data: theme });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
}

/**
 * PUT /api/theme
 * Body: { palette: { ... } }
 */
async function saveTheme(req, res) {
  try {
    const palette = sanitizePalette(req.body?.palette);
    if (!palette) {
      return res.status(400).json({ success: false, error: 'palette object with valid color values is required' });
    }

    const theme = await themeModel.saveDefault({
      palette,
      updatedBy: req.body?.updatedBy || null,
    });

    res.json({ success: true, data: theme });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
}

/**
 * DELETE /api/theme — remove saved palette (client falls back to colors.js defaults)
 */
async function resetTheme(req, res) {
  try {
    const deleted = await themeModel.removeDefault();
    res.json({
      success: true,
      message: deleted ? 'Theme reset to defaults' : 'No saved theme found',
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
}

module.exports = {
  getTheme,
  saveTheme,
  resetTheme,
  PALETTE_KEYS,
};
