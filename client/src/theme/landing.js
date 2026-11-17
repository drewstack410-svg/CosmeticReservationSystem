import { fonts } from './fonts';
import { palette as livePalette } from './colors';
import defaultStoryImage from '../assets/model.jpg';

export const displayFont = `"${fonts.display}", Georgia, "Times New Roman", serif`;

const LEGACY_STORY_IMAGES = new Set([
  'https://images.unsplash.com/photo-1616394584738-fc6e612e71b9?auto=format&fit=crop&w=1200&q=80',
]);

export const defaultLandingContent = {
  storyImage: defaultStoryImage,
  servicesSection: {
    eyebrow: 'What We Offer',
    title: 'Signature Treatments',
    subtitle:
      'Thoughtfully curated services and providing trusted aesthetic care for a more confident you.',
  },
  services: [
    {
      title: 'Facial & Skin Care',
      description:
        'Customized facials and advanced skin therapies to restore radiance, clarity, and a healthy glow.',
    },
    {
      title: 'Injectables & Fillers',
      description:
        'Subtle, artful enhancements that smooth lines and restore volume while preserving your natural expression.',
    },
    {
      title: 'Laser & Rejuvenation',
      description:
        'Precision laser treatments and resurfacing protocols tailored to refine texture and even skin tone.',
    },
    {
      title: 'Body Contouring',
      description:
        'Non-invasive sculpting and tightening solutions designed to complement your silhouette with grace.',
    },
  ],
  aboutSection: {
    eyebrow: 'Our Philosophy',
    title: 'The Art of Refined Beauty',
    subtitle: '',
  },
  teamSection: {
    eyebrow: 'Meet the Team',
    title: 'Your Aesthetic Specialists',
    subtitle:
      'Dedicated professionals committed to delivering exceptional care in a serene, welcoming environment.',
  },
  reviewsSection: {
    eyebrow: 'Client Stories',
    title: 'Ratings & Reviews',
    subtitle:
      'Real feedback from clients after their treatments — ratings and comments from completed visits.',
  },
  ctaSection: {
    title: 'Begin Your Beauty Journey With Us.',
    subtitle:
      'Schedule an appointment and discover a treatment plan crafted exclusively for you.',
    buttonLabel: 'Book Consultation',
  },
  contactSection: {
    eyebrow: 'Visit Us',
    subtitle:
      'We would be delighted to welcome you. Book an appointment now or learn more about our services.',
  },
};

/** Map live theme palette → landing semantic colors */
export function buildLandingColors(p = livePalette) {
  return {
    cream: p.background,
    blush: p.backgroundAlt,
    warmWhite: p.paper,
    roseGold: p.primary,
    roseGoldLight: p.primaryLight,
    charcoal: p.text,
    muted: p.textMuted,
    divider: p.border,
    accent: p.secondary,
    accentLight: p.secondaryLight,
    ink: p.ink,
    inkSoft: p.inkSoft,
    onInk: p.onInk,
    onInkMuted: p.onInkMuted,
    onInkHeading: p.onInkHeading,
    linkHover: p.linkHover,
    footerBg: p.footerBackground,
    footerText: p.footerText,
    footerHeading: p.footerHeading,
    footerTextMuted: p.footerTextMuted,
    footerBorder: p.footerBorder,
    footerHover: p.footerLinkHover,
    footerIcon: p.footerIcon,
    ctaBg: p.ink,
    ctaText: p.onInk,
    ctaHover: p.inkSoft,
    heroSurface: p.ink,
    footerSurface: p.ink,
  };
}

export function buildLandingStyles(colors = buildLandingColors()) {
  const sectionEyebrow = {
    display: 'block',
    letterSpacing: '0.22em',
    textTransform: 'uppercase',
    fontSize: { xs: '0.68rem', sm: '0.72rem' },
    fontWeight: 500,
    color: colors.roseGold,
    mb: 1.5,
  };

  const sectionTitleElegant = {
    fontFamily: displayFont,
    fontWeight: 400,
    fontSize: { xs: '2rem', sm: '2.35rem', md: '2.75rem' },
    lineHeight: 1.15,
    color: colors.charcoal,
    letterSpacing: '0.01em',
  };

  const sectionSubtitleElegant = {
    color: colors.muted,
    textAlign: 'center',
    fontSize: { xs: '0.9375rem', sm: '1.05rem' },
    lineHeight: 1.75,
    maxWidth: { xs: '100%', sm: 540, md: 600 },
    mx: 'auto',
    mb: { xs: 4, md: 5 },
    px: { xs: 0.5, sm: 0 },
  };

  const elegantCard = {
    bgcolor: colors.warmWhite,
    border: '1px solid',
    borderColor: colors.divider,
    borderRadius: 0,
    boxShadow: 'none',
    transition: 'transform 0.35s ease, box-shadow 0.35s ease',
    '&:hover': {
      transform: 'translateY(-4px)',
      boxShadow: `0 20px 48px ${colors.charcoal}14`,
    },
  };

  const navLinkSx = {
    color: colors.charcoal,
    fontWeight: 500,
    fontSize: { xs: '0.72rem', sm: '0.75rem', md: '0.78rem' },
    letterSpacing: '0.14em',
    textTransform: 'uppercase',
    px: { xs: 1, sm: 1.25, md: 1.75 },
    py: { xs: 0.75, md: 0.85 },
    minWidth: 'auto',
    borderRadius: 0,
    bgcolor: 'transparent',
    background: 'none',
    boxShadow: 'none',
    borderBottom: '2px solid transparent',
  };

  const navCtaSx = {
    background: `${colors.ctaBg} !important`,
    backgroundImage: 'none !important',
    color: `${colors.ctaText} !important`,
    borderRadius: 0,
    px: { xs: 2, md: 2.75 },
    py: { xs: 0.85, md: 1 },
    fontWeight: 500,
    fontSize: { xs: '0.68rem', sm: '0.72rem' },
    letterSpacing: '0.12em',
    textTransform: 'uppercase',
    boxShadow: 'none !important',
    '&:hover': {
      background: `${colors.ctaHover} !important`,
      backgroundImage: 'none !important',
      boxShadow: `0 8px 24px ${colors.charcoal}33 !important`,
    },
  };

  const footerPalette = {
    bg: colors.footerBg,
    text: colors.footerText,
    heading: colors.footerHeading,
    textMuted: colors.footerTextMuted,
    border: colors.footerBorder,
    hover: colors.footerHover,
    icon: colors.footerIcon,
  };

  const authHeading = {
    fontFamily: displayFont,
    fontWeight: 400,
    fontSize: { xs: '2rem', sm: '2.35rem' },
    lineHeight: 1.15,
    color: colors.charcoal,
  };

  const authSubheading = {
    color: colors.muted,
    fontSize: '0.9375rem',
    lineHeight: 1.65,
  };

  const authPrimaryButton = {
    ...navCtaSx,
    width: '100%',
    py: 1.5,
    fontWeight: 500,
  };

  const authOutlinedButton = {
    borderRadius: 0,
    borderColor: colors.divider,
    color: colors.charcoal,
    py: 1.35,
    fontWeight: 500,
    letterSpacing: '0.04em',
    '&:hover': {
      borderColor: colors.roseGold,
      bgcolor: colors.blush,
    },
  };

  const authForm = {
    '& .MuiOutlinedInput-root': {
      borderRadius: 0,
      bgcolor: colors.warmWhite,
      '& fieldset': { borderColor: colors.divider },
      '&:hover fieldset': { borderColor: colors.roseGold },
      '&.Mui-focused fieldset': { borderColor: colors.roseGold },
    },
    '& .MuiStepIcon-root.Mui-active': { color: colors.roseGold },
    '& .MuiStepIcon-root.Mui-completed': { color: colors.roseGold },
    '& .MuiStepLabel-label.Mui-active': { color: colors.charcoal, fontWeight: 600 },
    '& .MuiCheckbox-root.Mui-checked': { color: colors.roseGold },
  };

  const authLink = {
    color: colors.roseGold,
    fontWeight: 500,
    textDecoration: 'none',
    '&:hover': { color: colors.charcoal },
  };

  const authSectionTitle = {
    fontFamily: displayFont,
    fontWeight: 400,
    fontSize: '1.25rem',
    color: colors.charcoal,
  };

  const dashboardDrawerPaper = {
    boxSizing: 'border-box',
    bgcolor: colors.warmWhite,
    color: colors.charcoal,
    borderRight: `1px solid ${colors.divider}`,
  };

  const dashboardDrawerHeader = {
    bgcolor: colors.warmWhite,
    borderBottom: `1px solid ${colors.divider}`,
  };

  const dashboardNavItem = {
    py: 0.85,
    px: 1.5,
    minHeight: 44,
    borderRadius: 0,
    color: colors.muted,
    borderLeft: '2px solid transparent',
    '& .MuiListItemIcon-root': {
      color: 'inherit',
      minWidth: 38,
      '& .MuiSvgIcon-root': { fontSize: 22 },
    },
    '&:hover': {
      bgcolor: colors.blush,
      color: colors.charcoal,
      borderLeftColor: colors.roseGold,
      '& .MuiListItemIcon-root': { color: colors.roseGold },
    },
    '&.Mui-selected': {
      bgcolor: colors.blush,
      color: colors.charcoal,
      borderLeftColor: colors.roseGold,
      fontWeight: 600,
      '& .MuiListItemIcon-root': { color: colors.roseGold },
      '&:hover': {
        bgcolor: colors.blush,
        color: colors.charcoal,
        '& .MuiListItemIcon-root': { color: colors.roseGold },
      },
    },
  };

  const dashboardNavChildItem = {
    pl: 2,
    minHeight: 40,
    '& .MuiListItemIcon-root': {
      minWidth: 32,
      '& .MuiSvgIcon-root': { fontSize: 18 },
    },
  };

  const legalPageRoot = {
    display: 'flex',
    flexDirection: 'column',
    minHeight: '100vh',
    bgcolor: colors.cream,
  };

  const legalHero = {
    borderRadius: 0,
    p: { xs: 3, md: 4 },
    mb: 3,
    bgcolor: colors.warmWhite,
    border: `1px solid ${colors.divider}`,
    borderLeft: `3px solid ${colors.roseGold}`,
  };

  const legalTitle = {
    fontFamily: displayFont,
    fontWeight: 400,
    fontSize: { xs: '2rem', sm: '2.35rem', md: '2.75rem' },
    lineHeight: 1.15,
    color: colors.charcoal,
    letterSpacing: '0.01em',
  };

  const legalLastUpdated = {
    display: 'block',
    letterSpacing: '0.14em',
    textTransform: 'uppercase',
    fontSize: '0.72rem',
    fontWeight: 500,
    color: colors.roseGold,
    mt: 1.5,
  };

  const legalContentPaper = {
    p: { xs: 2.5, md: 4 },
    bgcolor: colors.warmWhite,
    border: `1px solid ${colors.divider}`,
    borderRadius: 0,
    boxShadow: 'none',
  };

  const legalSectionTitle = {
    fontFamily: displayFont,
    fontWeight: 400,
    fontSize: { xs: '1.2rem', md: '1.35rem' },
    color: colors.charcoal,
    mb: 1.5,
  };

  const legalBodyText = {
    color: colors.muted,
    fontSize: { xs: '0.9375rem', md: '1rem' },
    lineHeight: 1.75,
    mb: 1.5,
    '&:last-child': { mb: 0 },
  };

  const themePagePanel = {
    p: { xs: 2, md: 2.5 },
    bgcolor: colors.warmWhite,
    border: `1px solid ${colors.divider}`,
    borderRadius: 0,
    boxShadow: 'none',
  };

  const themePageToolbar = {
    ...themePagePanel,
    mb: 3,
    position: 'sticky',
    top: { xs: 64, sm: 72 },
    zIndex: 2,
    borderLeft: `3px solid ${colors.roseGold}`,
  };

  const themePageTitle = {
    fontFamily: displayFont,
    fontWeight: 400,
    fontSize: { xs: '1.35rem', md: '1.5rem' },
    lineHeight: 1.2,
    color: colors.charcoal,
  };

  const themePageSectionTitle = {
    fontFamily: displayFont,
    fontWeight: 400,
    fontSize: { xs: '1.15rem', md: '1.25rem' },
    lineHeight: 1.25,
    color: colors.charcoal,
    mb: 0.5,
  };

  const themePageDescription = {
    color: colors.muted,
    fontSize: { xs: '0.875rem', sm: '0.9375rem' },
    lineHeight: 1.65,
    mb: 2,
  };

  const themePageCaption = {
    color: colors.muted,
    fontSize: '0.8125rem',
    lineHeight: 1.4,
  };

  const themePageForm = authForm;

  const themePagePrimaryButton = {
    ...navCtaSx,
    px: 2.5,
    py: 1,
    fontSize: '0.75rem',
  };

  const themePageOutlinedButton = {
    ...authOutlinedButton,
    px: 2.5,
    py: 1,
    fontSize: '0.75rem',
  };

  const themePageAccordion = {
    mb: 1,
    border: `1px solid ${colors.divider}`,
    borderRadius: '0 !important',
    bgcolor: colors.warmWhite,
    '&:before': { display: 'none' },
    overflow: 'hidden',
    boxShadow: 'none',
  };

  return {
    colors,
    sectionEyebrow,
    sectionTitleElegant,
    sectionSubtitleElegant,
    elegantCard,
    navLinkSx,
    navCtaSx,
    footerPalette,
    authHeading,
    authSubheading,
    authPrimaryButton,
    authOutlinedButton,
    authForm,
    authLink,
    authSectionTitle,
    dashboardDrawerPaper,
    dashboardDrawerHeader,
    dashboardNavItem,
    dashboardNavChildItem,
    legalPageRoot,
    legalHero,
    legalTitle,
    legalLastUpdated,
    legalContentPaper,
    legalSectionTitle,
    legalBodyText,
    themePagePanel,
    themePageToolbar,
    themePageTitle,
    themePageSectionTitle,
    themePageDescription,
    themePageCaption,
    themePageForm,
    themePagePrimaryButton,
    themePageOutlinedButton,
    themePageAccordion,
  };
}

export function normalizeLandingContent(landing, companyName = '') {
  const base = defaultLandingContent;
  const source = landing && typeof landing === 'object' ? landing : {};

  const aboutSubtitle =
    source.aboutSection?.subtitle?.trim()
    || (companyName
      ? `At ${companyName}, we believe elegance is personal — a quiet confidence that begins with skin that feels as beautiful as it looks.`
      : base.aboutSection.subtitle);

  const configuredStoryImage = source.storyImage?.trim() || '';
  const storyImage = !configuredStoryImage || LEGACY_STORY_IMAGES.has(configuredStoryImage)
    ? base.storyImage
    : configuredStoryImage;

  return {
    storyImage,
    servicesSection: { ...base.servicesSection, ...source.servicesSection },
    services:
      Array.isArray(source.services) && source.services.length > 0
        ? source.services
        : base.services,
    aboutSection: {
      ...base.aboutSection,
      ...source.aboutSection,
      subtitle: aboutSubtitle,
    },
    teamSection: { ...base.teamSection, ...source.teamSection },
    reviewsSection: { ...base.reviewsSection, ...source.reviewsSection },
    ctaSection: { ...base.ctaSection, ...source.ctaSection },
    contactSection: { ...base.contactSection, ...source.contactSection },
  };
}
