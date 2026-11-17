/** Shared responsive spacing, typography, and layout tokens */

export const section = {
  py: { xs: 5, sm: 7, md: 10 },
  scrollMarginTop: { xs: '76px', sm: '88px', md: '96px' },
};

export const sectionTitle = {
  fontWeight: 600,
  textAlign: 'center',
  fontSize: { xs: '1.5rem', sm: '1.75rem', md: '2.125rem' },
  lineHeight: 1.25,
};

export const sectionSubtitle = {
  color: 'text.secondary',
  textAlign: 'center',
  fontSize: { xs: '0.9375rem', sm: '1rem' },
  lineHeight: 1.7,
  maxWidth: { xs: '100%', sm: 520, md: 560 },
  mx: 'auto',
  mb: { xs: 3, sm: 4, md: 5 },
  px: { xs: 0.5, sm: 0 },
};

export const cardPadding = { xs: 2, sm: 2.5, md: 3 };
export const cardPaddingLg = { xs: 2.5, sm: 3, md: 4 };

export const gridSpacing = { xs: 2, sm: 3, md: 4 };

export const heroHeight = { xs: '95vh', sm: 'min(90vh, 800px)', md: '95vh' };

export const logoSize = {
  nav: { width: { xs: 40, sm: 44, md: 48 }, height: { xs: 40, sm: 44, md: 48 } },
  footer: { width: { xs: 44, md: 52 }, height: { xs: 44, md: 52 } },
  drawer: { width: { xs: 84, sm: 96 }, height: { xs: 84, sm: 96 } },
};

export const logoText = {
  nav: { fontSize: { xs: '1.1rem', sm: '1.2rem', md: '1.4rem' } },
  footer: { fontSize: { xs: '1.3rem', md: '1.7rem' } },
  drawer: { fontSize: { xs: '1.1rem', sm: '1.2rem' } },
};

export const iconBox = {
  sm: { width: { xs: 40, md: 44 }, height: { xs: 40, md: 44 } },
  md: { width: { xs: 44, md: 48 }, height: { xs: 44, md: 48 } },
};

export const avatarSize = {
  team: { width: { xs: 72, sm: 84, md: 96 }, height: { xs: 72, sm: 84, md: 96 } },
};

export const priceDisplay = {
  fontSize: { xs: '1.75rem', sm: '2.25rem', md: '2.75rem' },
  fontWeight: 700,
  lineHeight: 1.1,
};

export const cardHeading = {
  fontWeight: 600,
  fontSize: { xs: '1.05rem', sm: '1.15rem', md: '1.25rem' },
};

export const bodyTextSm = {
  fontSize: { xs: '0.8125rem', sm: '0.875rem' },
  lineHeight: 1.6,
};

export const bodyTextMd = {
  fontSize: { xs: '0.875rem', sm: '1rem' },
  lineHeight: 1.65,
};

export const listIconSize = { xs: 18, sm: 20 };

export const authPaper = {
  p: { xs: 2.5, sm: 3, md: 4 },
  borderRadius: { xs: 2, md: 2 },
};

export const drawerWidth = { xs: 'min(88vw, 300px)', sm: 300 };
