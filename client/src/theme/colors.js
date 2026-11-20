/**
 * App color palette.
 * `defaultPalette` is the fallback; `palette` is the live object (mutated on load/save).
 */

export const defaultPalette = {
  primary: '#a855f7',
  primaryLight: '#c084fc',
  primaryDark: '#9333ea',
  primaryContrast: '#ffffff',

  secondary: '#00b4d8',
  secondaryLight: '#00d2ff',
  secondaryDark: '#0096c7',
  secondaryContrast: '#ffffff',

  background: '#ffffff',
  backgroundAlt: '#f8f5ff',
  paper: '#ffffff',

  text: '#1a1a2e',
  textMuted: '#64748b',

  ink: '#0b0d17',
  inkSoft: '#12141f',
  onInk: '#ffffff',
  onInkMuted: '#94a3b8',
  onInkHeading: '#e2e8f0',

  border: '#e2e8f0',
  borderHover: '#cbd5e1',
  borderOnInk: 'rgba(148, 163, 184, 0.2)',
  overlay: 'rgba(255, 255, 255, 0.08)',
  navHover: 'rgba(168, 85, 247, 0.08)',
  linkHover: '#c084fc',

  error: '#ef4444',
  success: '#10b981',
  warning: '#f59e0b',
  info: '#00b4d8',

  buttonStyle: 'gradient',
  gradientButton: 'linear-gradient(135deg, #00d2ff 0%, #a855f7 100%)',
  gradientButtonHover: 'linear-gradient(135deg, #00b4d8 0%, #9333ea 100%)',

  // Legacy keys kept for backward compatibility with saved themes
  gradientHero: 'linear-gradient(180deg, #0b0d17 0%, #12141f 55%, #0b0d17 100%)',
  gradientFooter: 'linear-gradient(160deg, #0b0d17 0%, #12141f 55%, #1a1a2e 100%)',
  gradientAccent: 'linear-gradient(160deg, #0b0d17 0%, #12141f 100%)',
  gradientGlow: 'radial-gradient(circle at 85% 20%, rgba(168, 85, 247, 0.14) 0%, transparent 50%)',

  /** Dashboard header + landing page navbar */
  navbarBackground: 'rgba(255, 255, 255, 0.92)',
  navbarBorder: '#e2e8f0',
  navbarText: '#1a1a2e',
  navbarTextActive: '#a855f7',
  navbarDrawerHeader: 'rgba(255, 255, 255, 0.92)',

  /** Public site footer */
  footerBackground: '#0b0d17',
  footerText: '#ffffff',
  footerHeading: '#e2e8f0',
  footerTextMuted: '#94a3b8',
  footerLinkHover: '#c084fc',
  footerBorder: 'rgba(148, 163, 184, 0.2)',
  footerIcon: '#a855f7',
};

/** Live palette — same object reference across the app */
export const palette = { ...defaultPalette };

export const paletteFieldGroups = [
  {
    title: 'Surfaces',
    fields: [
      { key: 'background', label: 'Background', type: 'color' },
      { key: 'backgroundAlt', label: 'Background alt', type: 'color' },
      { key: 'paper', label: 'Paper', type: 'color' },
      { key: 'ink', label: 'Ink', type: 'color' },
      { key: 'inkSoft', label: 'Ink soft', type: 'color' },
    ],
  },
  {
    title: 'Text',
    fields: [
      { key: 'text', label: 'Text', type: 'color' },
      { key: 'textMuted', label: 'Text muted', type: 'color' },
      { key: 'onInk', label: 'On ink', type: 'color' },
      { key: 'onInkMuted', label: 'On ink muted', type: 'color' },
      { key: 'onInkHeading', label: 'On ink heading', type: 'color' },
    ],
  },
  {
    title: 'Brand colors',
    fields: [
      { key: 'primary', label: 'Primary', type: 'color' },
      { key: 'primaryLight', label: 'Primary light', type: 'color' },
      { key: 'primaryDark', label: 'Primary dark', type: 'color' },
      { key: 'primaryContrast', label: 'Primary contrast', type: 'color' },
      { key: 'secondary', label: 'Secondary', type: 'color' },
      { key: 'secondaryLight', label: 'Secondary light', type: 'color' },
      { key: 'secondaryDark', label: 'Secondary dark', type: 'color' },
      { key: 'secondaryContrast', label: 'Secondary contrast', type: 'color' },
    ],
  },
  {
    title: 'Borders & overlays',
    fields: [
      { key: 'border', label: 'Border', type: 'color' },
      { key: 'borderHover', label: 'Border hover', type: 'color' },
      { key: 'borderOnInk', label: 'Border on ink', type: 'text' },
      { key: 'overlay', label: 'Overlay', type: 'text' },
      { key: 'navHover', label: 'Nav hover', type: 'text' },
      { key: 'linkHover', label: 'Link hover', type: 'color' },
    ],
  },
  {
    title: 'Status',
    fields: [
      { key: 'error', label: 'Error', type: 'color' },
      { key: 'success', label: 'Success', type: 'color' },
      { key: 'warning', label: 'Warning', type: 'color' },
      { key: 'info', label: 'Info', type: 'color' },
    ],
  },
  {
    title: 'Buttons',
    fields: [
      {
        key: 'buttonStyle',
        label: 'Button style',
        type: 'select',
        options: [
          { value: 'gradient', label: 'Gradient' },
          { value: 'flat', label: 'Flat (solid primary)' },
        ],
      },
      { key: 'gradientButton', label: 'Gradient fill', type: 'text', whenStyle: 'gradient' },
      { key: 'gradientButtonHover', label: 'Gradient hover', type: 'text', whenStyle: 'gradient' },
      { key: 'primary', label: 'Button fill', type: 'color', whenStyle: 'flat' },
      { key: 'primaryDark', label: 'Button hover', type: 'color', whenStyle: 'flat' },
      { key: 'primaryContrast', label: 'Button text', type: 'color', whenStyle: 'flat' },
    ],
  },
  {
    title: 'Navbar',
    fields: [
      { key: 'navbarBackground', label: 'Background', type: 'color', alpha: true },
      { key: 'navbarBorder', label: 'Border', type: 'color' },
      { key: 'navbarText', label: 'Text', type: 'color' },
      { key: 'navbarTextActive', label: 'Active link', type: 'color' },
      { key: 'navbarDrawerHeader', label: 'Mobile menu header', type: 'color' },
    ],
  },
  {
    title: 'Footer',
    fields: [
      { key: 'footerBackground', label: 'Background', type: 'color' },
      { key: 'footerText', label: 'Text', type: 'color' },
      { key: 'footerHeading', label: 'Heading', type: 'color' },
      { key: 'footerTextMuted', label: 'Muted text', type: 'color' },
      { key: 'footerLinkHover', label: 'Link hover', type: 'color' },
      { key: 'footerBorder', label: 'Divider', type: 'text' },
      { key: 'footerIcon', label: 'Contact icons', type: 'color' },
    ],
  },
];

export function resolveButtonStyle(value) {
  return value === 'flat' ? 'flat' : 'gradient';
}

export function isPaletteFieldVisible(field, paletteDraft = palette) {
  if (!field.whenStyle) return true;
  return field.whenStyle === resolveButtonStyle(paletteDraft.buttonStyle);
}

function buildColors(p) {
  return {
    primary: {
      main: p.primary,
      light: p.primaryLight,
      dark: p.primaryDark,
      contrastText: p.primaryContrast,
    },
    secondary: {
      main: p.secondary,
      light: p.secondaryLight,
      dark: p.secondaryDark,
      contrastText: p.secondaryContrast,
    },
    background: {
      default: p.background,
      paper: p.paper,
    },
    text: {
      primary: p.text,
      secondary: p.textMuted,
    },
    error: { main: p.error },
    warning: { main: p.warning },
    info: { main: p.info },
    success: { main: p.success },
    divider: p.border,
    border: {
      default: p.border,
      hover: p.borderHover,
      focus: p.primary,
    },
    gradient: {
      button: p.gradientButton,
      buttonHover: p.gradientButtonHover,
      scrollbar: p.gradientButton,
      scrollbarHover: p.gradientButtonHover,
    },
  };
}

/** MUI theme shape — kept in sync via syncThemePalette */
export const colors = buildColors(palette);

/**
 * Styles for MUI contained primary buttons (gradient or flat).
 * @param {typeof defaultPalette} [p]
 */
export function getContainedButtonStyles(p = palette) {
  const isFlat = resolveButtonStyle(p.buttonStyle) === 'flat';

  if (isFlat) {
    return {
      backgroundColor: p.primary,
      backgroundImage: 'none',
      color: p.primaryContrast,
      '&:hover': {
        backgroundColor: p.primaryDark,
        backgroundImage: 'none',
        color: p.primaryContrast,
      },
    };
  }

  return {
    background: p.gradientButton,
    backgroundColor: 'transparent',
    backgroundImage: 'none',
    color: p.primaryContrast,
    '&:hover': {
      background: p.gradientButtonHover,
      backgroundColor: 'transparent',
      backgroundImage: 'none',
      color: p.primaryContrast,
    },
  };
}

function syncColorsFromPalette(p) {
  colors.primary.main = p.primary;
  colors.primary.light = p.primaryLight;
  colors.primary.dark = p.primaryDark;
  colors.primary.contrastText = p.primaryContrast;
  colors.secondary.main = p.secondary;
  colors.secondary.light = p.secondaryLight;
  colors.secondary.dark = p.secondaryDark;
  colors.secondary.contrastText = p.secondaryContrast;
  colors.background.default = p.background;
  colors.background.paper = p.paper;
  colors.text.primary = p.text;
  colors.text.secondary = p.textMuted;
  colors.error.main = p.error;
  colors.warning.main = p.warning;
  colors.info.main = p.info;
  colors.success.main = p.success;
  colors.divider = p.border;
  colors.border.default = p.border;
  colors.border.hover = p.borderHover;
  colors.border.focus = p.primary;
  colors.gradient.button = p.gradientButton;
  colors.gradient.buttonHover = p.gradientButtonHover;
  colors.gradient.scrollbar = p.gradientButton;
  colors.gradient.scrollbarHover = p.gradientButtonHover;
}

/**
 * Merge overrides onto defaultPalette and apply live palette + CSS variables.
 * @param {Partial<typeof defaultPalette>} [overrides]
 */
export function syncThemePalette(overrides = {}) {
  const merged = { ...defaultPalette, ...overrides };
  Object.keys(defaultPalette).forEach((key) => {
    palette[key] = merged[key];
  });
  syncColorsFromPalette(palette);
  applyColorVariables(palette);
  return palette;
}

export function applyColorVariables(p = palette) {
  const root = document.documentElement;
  root.style.setProperty('--palette-primary', p.primary);
  root.style.setProperty('--palette-primary-light', p.primaryLight);
  root.style.setProperty('--palette-primary-dark', p.primaryDark);
  root.style.setProperty('--palette-secondary', p.secondary);
  root.style.setProperty('--palette-background', p.background);
  root.style.setProperty('--palette-paper', p.paper);
  root.style.setProperty('--palette-text', p.text);
  root.style.setProperty('--palette-text-muted', p.textMuted);
  root.style.setProperty('--palette-ink', p.ink);
  root.style.setProperty('--palette-on-ink', p.onInk);
  root.style.setProperty('--palette-border', p.border);
  root.style.setProperty('--gradient-button', p.gradientButton);
  root.style.setProperty('--gradient-button-hover', p.gradientButtonHover);
  root.style.setProperty('--palette-navbar-background', p.navbarBackground);
  root.style.setProperty('--palette-navbar-border', p.navbarBorder);
  root.style.setProperty('--palette-navbar-text', p.navbarText);
  root.style.setProperty('--palette-navbar-text-active', p.navbarTextActive);
  root.style.setProperty('--palette-navbar-drawer-header', p.navbarDrawerHeader);
  root.style.setProperty('--palette-footer-background', p.footerBackground);
  root.style.setProperty('--palette-footer-text', p.footerText);
  root.style.setProperty('--palette-footer-heading', p.footerHeading);
  root.style.setProperty('--palette-footer-text-muted', p.footerTextMuted);
  root.style.setProperty('--palette-footer-link-hover', p.footerLinkHover);
  root.style.setProperty('--palette-footer-border', p.footerBorder);
  root.style.setProperty('--palette-footer-icon', p.footerIcon);
}

applyColorVariables(palette);
