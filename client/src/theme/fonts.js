/**
 * Typography tokens — font families and Google Fonts loading.
 */
export const fonts = {
  /** Primary UI font (loaded via index.html) */
  primary: 'Jost',
  /** Serif display font for elegant headings */
  display: 'Cormorant Garamond',
  fallback: [
    '-apple-system',
    'BlinkMacSystemFont',
    '"Segoe UI"',
    'Roboto',
    '"Helvetica Neue"',
    'Arial',
    'sans-serif',
  ],
};

export const fontFamily = [
  `"${fonts.primary}"`,
  ...fonts.fallback,
].join(', ');

export const googleFontsUrl =
  'https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,400;0,500;0,600;1,400&family=Jost:wght@300;400;500;600&display=swap';

export const typography = {
  fontFamily,
  h1: {
    fontFamily: `"${fonts.display}", ${fontFamily}`,
    fontWeight: 700,
    fontSize: '2.5rem',
    letterSpacing: '-0.02em',
  },
  h2: {
    fontFamily: `"${fonts.display}", ${fontFamily}`,
    fontWeight: 600,
    fontSize: '2rem',
    letterSpacing: '-0.01em',
  },
  h3: {
    fontWeight: 600,
    fontSize: '1.75rem',
  },
  h4: {
    fontWeight: 600,
    fontSize: '1.5rem',
  },
  h5: {
    fontWeight: 500,
    fontSize: '1.25rem',
  },
  h6: {
    fontWeight: 500,
    fontSize: '1rem',
  },
  button: {
    textTransform: 'none',
    fontWeight: 500,
  },
};
