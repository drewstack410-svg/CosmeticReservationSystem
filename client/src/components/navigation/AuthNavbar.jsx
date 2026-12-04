import * as React from 'react';
import {
  Box,
  Toolbar,
  IconButton,
  Container,
  Button,
  Drawer,
  List,
  ListItem,
  ListItemButton,
  ListItemText,
  useScrollTrigger,
} from '@mui/material';
import MenuIcon from '@mui/icons-material/Menu';
import CloseIcon from '@mui/icons-material/Close';
import ArrowOutward from '@mui/icons-material/ArrowOutward';
import { useNavigate, useLocation } from 'react-router-dom';
import PropTypes from 'prop-types';
import Logo from '../Logo';
import { useLicense } from '../../contexts/LicenseContext';
import { useCapstone } from '../../config/capstone';
import { getPublicNavLinks } from '../../config/publicNavLinks';
import { navigateToPublicLink } from '../../utils/publicNavigation';
import { drawerWidth as responsiveDrawerWidth } from '../../theme/responsive';
import { palette } from '../../theme/colors';
import { useThemePaletteVersion } from '../../contexts/ThemePaletteProvider';
import { useLandingTheme } from '../../hooks/useLandingTheme';
import { displayFont } from '../../theme/landing';

const SCROLL_SPY_OFFSET = 120;

function getActiveSectionFromScroll(sectionIds) {
  const scrollPosition = window.scrollY + SCROLL_SPY_OFFSET;
  let current = '';

  sectionIds.forEach((id) => {
    const element = document.getElementById(id);
    if (!element) return;
    const top = element.getBoundingClientRect().top + window.scrollY;
    if (scrollPosition >= top) {
      current = id;
    }
  });

  return current;
}

function NavLink({
  index,
  label,
  path,
  isActive,
  onNavigate,
  activeColor,
  textColor,
  mutedColor,
}) {
  return (
    <Button
      variant="text"
      disableRipple
      onClick={() => onNavigate(path)}
      sx={{
        position: 'relative',
        minWidth: 'auto',
        borderRadius: 0,
        px: { md: 1.5, lg: 1.85 },
        py: 1,
        color: isActive ? activeColor : textColor,
        bgcolor: 'transparent',
        background: 'none',
        boxShadow: 'none',
        display: 'inline-flex',
        alignItems: 'baseline',
        gap: 0.75,
        '&:hover': {
          bgcolor: 'transparent',
          background: 'none',
          color: activeColor,
          '& .nav-index': { opacity: 1, color: activeColor },
        },
        '&::after': {
          content: '""',
          position: 'absolute',
          left: 12,
          right: 12,
          bottom: 4,
          height: 2,
          bgcolor: activeColor,
          transform: isActive ? 'scaleX(1)' : 'scaleX(0)',
          transformOrigin: 'left center',
          transition: 'transform 0.25s ease',
        },
        '&:hover::after': {
          transform: 'scaleX(1)',
        },
      }}
    >
      <Box
        component="span"
        className="nav-index"
        sx={{
          fontFamily: displayFont,
          fontSize: '0.78rem',
          lineHeight: 1,
          color: isActive ? activeColor : mutedColor,
          opacity: isActive ? 1 : 0.55,
          transition: 'opacity 0.2s ease, color 0.2s ease',
        }}
      >
        {index}
      </Box>
      <Box
        component="span"
        sx={{
          fontSize: '0.72rem',
          fontWeight: isActive ? 600 : 500,
          letterSpacing: '0.16em',
          textTransform: 'uppercase',
          lineHeight: 1.2,
        }}
      >
        {label}
      </Box>
    </Button>
  );
}

NavLink.propTypes = {
  index: PropTypes.string.isRequired,
  label: PropTypes.string.isRequired,
  path: PropTypes.string.isRequired,
  isActive: PropTypes.bool.isRequired,
  onNavigate: PropTypes.func.isRequired,
  activeColor: PropTypes.string.isRequired,
  textColor: PropTypes.string.isRequired,
  mutedColor: PropTypes.string.isRequired,
};

function AuthNavbar({ overlay = false }) {
  const { colors } = useLandingTheme();
  const themePaletteVersion = useThemePaletteVersion();
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [activeSection, setActiveSection] = React.useState('');
  const navigate = useNavigate();
  const location = useLocation();
  const { licenseProfile, loading: licenseLoading } = useLicense();
  const { isCapstone, licensingEnabled } = useCapstone();
  const scrolled = useScrollTrigger({ disableHysteresis: true, threshold: 16 });

  const useLandingPalette = overlay;

  const navLinks = React.useMemo(
    () => getPublicNavLinks(licenseProfile, { licenseLoading, isCapstone, licensingEnabled }),
    [licenseProfile, licenseLoading, isCapstone, licensingEnabled],
  );

  React.useEffect(() => {
    if (location.pathname !== '/') {
      setActiveSection('');
      return undefined;
    }

    const sectionIds = navLinks
      .map((link) => link.sectionId)
      .filter(Boolean);

    const updateActiveSection = () => {
      setActiveSection(getActiveSectionFromScroll(sectionIds));
    };

    updateActiveSection();

    let ticking = false;
    const onScroll = () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        updateActiveSection();
        ticking = false;
      });
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', updateActiveSection);

    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', updateActiveSection);
    };
  }, [location.pathname, navLinks]);

  const handleDrawerClose = () => setMobileOpen(false);
  const handleDrawerToggle = () => setMobileOpen((open) => !open);

  const handleNavigate = (path) => {
    handleDrawerClose();
    navigateToPublicLink(navigate, location, path);
  };

  const isElevated = scrolled || !overlay;
  const onDarkHero = overlay && !scrolled;

  const navTextColor = onDarkHero
    ? '#f8fafc'
    : (useLandingPalette ? palette.navbarText : colors.charcoal);
  const navMutedColor = onDarkHero
    ? 'rgba(248, 250, 252, 0.72)'
    : (useLandingPalette ? `${palette.navbarText}99` : colors.muted);
  const navActiveColor = useLandingPalette ? palette.navbarTextActive : colors.roseGold;
  const drawerBg = useLandingPalette ? palette.navbarBackground : colors.warmWhite;
  const drawerBorderColor = useLandingPalette ? palette.navbarBorder : colors.divider;

  const shellSx = {
    position: overlay ? 'fixed' : 'sticky',
    top: 0,
    left: 0,
    right: 0,
    zIndex: (theme) => theme.zIndex.appBar + 1,
    px: 0,
    pt: 0,
    transition: 'padding 0.3s ease',
  };

  const barSx = React.useMemo(() => {
    if (useLandingPalette) {
      if (onDarkHero) {
        return {
          borderRadius: 0,
          border: 'none',
          borderBottom: '1px solid rgba(255,255,255,0.08)',
          bgcolor: 'rgba(11, 13, 23, 0.55)',
          backdropFilter: 'blur(18px)',
          WebkitBackdropFilter: 'blur(18px)',
          color: '#f8fafc',
          boxShadow: 'none',
          transition: 'background-color 0.3s ease, box-shadow 0.3s ease, border-color 0.3s ease',
          position: 'relative',
          overflow: 'hidden',
          '&::after': {
            content: '""',
            position: 'absolute',
            left: '50%',
            bottom: 0,
            width: '40%',
            height: 2,
            transform: 'translateX(-50%)',
            background: `linear-gradient(90deg, transparent, ${palette.navbarTextActive}, transparent)`,
            opacity: 0.85,
          },
        };
      }

      return {
        borderRadius: 0,
        border: 'none',
        borderBottom: `1px solid ${palette.navbarBorder}`,
        bgcolor: palette.navbarBackground,
        backdropFilter: 'blur(18px)',
        WebkitBackdropFilter: 'blur(18px)',
        color: palette.navbarText,
        boxShadow: '0 10px 30px rgba(26, 26, 46, 0.06)',
        transition: 'background-color 0.3s ease, box-shadow 0.3s ease, border-color 0.3s ease',
        position: 'relative',
        overflow: 'hidden',
        '&::after': {
          content: '""',
          position: 'absolute',
          left: '50%',
          bottom: 0,
          width: '40%',
          height: 2,
          transform: 'translateX(-50%)',
          background: `linear-gradient(90deg, transparent, ${palette.navbarTextActive}, transparent)`,
          opacity: 0.9,
        },
      };
    }

    return {
      borderRadius: 0,
      border: '1px solid',
      borderColor: colors.divider,
      bgcolor: `${colors.warmWhite}f2`,
      backdropFilter: 'blur(18px)',
      WebkitBackdropFilter: 'blur(18px)',
      boxShadow: '0 12px 36px rgba(44, 40, 37, 0.08)',
      transition: 'background-color 0.3s ease, box-shadow 0.3s ease',
    };
  }, [
    useLandingPalette,
    themePaletteVersion,
    onDarkHero,
    colors.divider,
    colors.warmWhite,
  ]);

  const ctaSx = {
    backgroundImage: `linear-gradient(135deg, ${colors.accent || colors.roseGold} 0%, ${colors.roseGoldLight} 100%) !important`,
    backgroundColor: `${colors.roseGold} !important`,
    color: `${colors.onInk || '#fff'} !important`,
    borderRadius: 999,
    px: { xs: 2, md: 2.5 },
    py: { xs: 0.9, md: 1 },
    fontWeight: 600,
    fontSize: '0.7rem',
    letterSpacing: '0.12em',
    textTransform: 'uppercase',
    boxShadow: 'none !important',
    minWidth: 'auto',
    '&:hover': {
      filter: 'brightness(1.06)',
      boxShadow: `0 10px 28px ${colors.roseGold}44 !important`,
    },
  };

  const drawer = (
    <Box
      sx={{
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
        bgcolor: drawerBg,
      }}
    >
      <Box
        sx={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          px: 2.5,
          py: 2,
          borderBottom: '1px solid',
          borderColor: drawerBorderColor,
          color: navTextColor,
        }}
      >
        <Logo
          variant="nav"
          onClick={() => {
            handleDrawerClose();
            navigate('/');
          }}
          sx={{ color: 'inherit' }}
        />
        <IconButton
          onClick={handleDrawerClose}
          aria-label="Close menu"
          size="small"
          sx={{ color: navTextColor }}
        >
          <CloseIcon />
        </IconButton>
      </Box>

      <List sx={{ flexGrow: 1, px: 1.5, py: 2.5, color: navTextColor }}>
        {navLinks.map((link, index) => {
          const isActive = link.sectionId
            ? activeSection === link.sectionId
            : location.pathname === link.path;
          const indexLabel = String(index + 1).padStart(2, '0');
          return (
            <ListItem key={link.label} disablePadding sx={{ mb: 0.75 }}>
              <ListItemButton
                onClick={() => handleNavigate(link.path)}
                selected={isActive}
                sx={{
                  borderRadius: 1.5,
                  py: 1.5,
                  px: 1.75,
                  gap: 1.5,
                  border: '1px solid',
                  borderColor: isActive ? `${navActiveColor}55` : 'transparent',
                  bgcolor: isActive ? `${navActiveColor}12` : 'transparent',
                  '&:hover': {
                    bgcolor: `${navActiveColor}10`,
                    borderColor: `${navActiveColor}33`,
                  },
                  '&.Mui-selected': {
                    bgcolor: `${navActiveColor}12`,
                    '&:hover': { bgcolor: `${navActiveColor}14` },
                  },
                }}
              >
                <Box
                  component="span"
                  sx={{
                    fontFamily: displayFont,
                    fontSize: '1.15rem',
                    color: navActiveColor,
                    minWidth: 28,
                    lineHeight: 1,
                  }}
                >
                  {indexLabel}
                </Box>
                <ListItemText
                  primary={link.label}
                  primaryTypographyProps={{
                    fontWeight: isActive ? 600 : 500,
                    fontSize: '0.82rem',
                    letterSpacing: '0.14em',
                    textTransform: 'uppercase',
                    color: navTextColor,
                  }}
                />
              </ListItemButton>
            </ListItem>
          );
        })}
      </List>

      <Box
        sx={{
          p: 2.5,
          pt: 1,
          display: 'flex',
          flexDirection: 'column',
          gap: 1.25,
          borderTop: `1px solid ${drawerBorderColor}`,
        }}
      >
        <Button
          fullWidth
          variant="outlined"
          size="large"
          onClick={() => handleNavigate('/login')}
          sx={{
            borderRadius: 999,
            borderColor: drawerBorderColor,
            color: navTextColor,
            letterSpacing: '0.1em',
            textTransform: 'uppercase',
            fontSize: '0.72rem',
            py: 1.2,
            '&:hover': {
              borderColor: navActiveColor,
              bgcolor: `${navActiveColor}10`,
            },
          }}
        >
          Login
        </Button>
        {!isCapstone && (
          <Button
            fullWidth
            variant="contained"
            disableElevation
            size="large"
            endIcon={<ArrowOutward sx={{ fontSize: 16 }} />}
            onClick={() => handleNavigate('/signup')}
            sx={{ ...ctaSx, width: '100%', py: 1.25 }}
          >
            Sign Up
          </Button>
        )}
      </Box>
    </Box>
  );

  const toolbar = (
    <Toolbar
      sx={{
        minHeight: {
          xs: 58,
          sm: isElevated ? 64 : 70,
          md: isElevated ? 68 : 76,
        },
        px: { xs: 2, sm: 2.5, md: 3.5 },
        color: navTextColor,
        transition: 'min-height 0.3s ease',
        display: 'grid',
        gridTemplateColumns: {
          xs: '1fr auto',
          md: '1fr auto 1fr',
        },
        alignItems: 'center',
        columnGap: { xs: 1, md: 2 },
      }}
    >
      <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-start', minWidth: 0 }}>
        <Box sx={{ display: { xs: 'none', md: 'flex' } }}>
          <Logo variant="nav" sx={{ color: 'inherit' }} />
        </Box>
        <Box sx={{ display: { xs: 'flex', md: 'none' }, alignItems: 'center', gap: 0.5, minWidth: 0 }}>
          <IconButton
            aria-label="Open menu"
            onClick={handleDrawerToggle}
            sx={{ color: 'inherit', ml: -0.75 }}
          >
            <MenuIcon />
          </IconButton>
          <Logo variant="nav" sx={{ color: 'inherit' }} />
        </Box>
      </Box>

      <Box
        sx={{
          display: { xs: 'none', md: 'flex' },
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Box
          sx={{
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: 0.25,
          }}
        >
          {navLinks.map((link, index) => {
            const isActive = link.sectionId
              ? activeSection === link.sectionId
              : location.pathname === link.path;
            return (
              <NavLink
                key={link.label}
                index={String(index + 1).padStart(2, '0')}
                label={link.label}
                path={link.path}
                isActive={isActive}
                onNavigate={handleNavigate}
                activeColor={navActiveColor}
                textColor={navTextColor}
                mutedColor={navMutedColor}
              />
            );
          })}
        </Box>
      </Box>

      <Box
        sx={{
          display: { xs: 'none', md: 'flex' },
          alignItems: 'center',
          justifyContent: 'flex-end',
          gap: 1.5,
        }}
      >
        <Button
          variant="text"
          disableRipple
          onClick={() => navigate('/login')}
          sx={{
            minWidth: 'auto',
            px: 1,
            color: navMutedColor,
            fontSize: '0.72rem',
            fontWeight: 500,
            letterSpacing: '0.14em',
            textTransform: 'uppercase',
            borderRadius: 0,
            '&:hover': {
              bgcolor: 'transparent',
              color: navTextColor,
            },
          }}
        >
          Login
        </Button>
        {!isCapstone && (
          <Button
            variant="contained"
            disableElevation
            endIcon={<ArrowOutward sx={{ fontSize: 15 }} />}
            onClick={() => navigate('/signup')}
            sx={ctaSx}
          >
            Sign Up
          </Button>
        )}
      </Box>

      <Box sx={{ display: { xs: 'flex', md: 'none' }, justifyContent: 'flex-end' }}>
        {!isCapstone && (
          <Button
            variant="contained"
            disableElevation
            onClick={() => navigate('/signup')}
            sx={{ ...ctaSx, px: 1.75 }}
          >
            Sign Up
          </Button>
        )}
      </Box>
    </Toolbar>
  );

  return (
    <>
      <Box sx={shellSx}>
        {overlay ? (
          <Box sx={{ width: '100%', ...barSx }}>{toolbar}</Box>
        ) : (
          <Container maxWidth="lg" disableGutters>
            <Box sx={barSx}>{toolbar}</Box>
          </Container>
        )}
      </Box>

      {!overlay && <Box sx={{ height: { xs: 8, md: 0 } }} aria-hidden />}

      <Drawer
        variant="temporary"
        anchor="right"
        open={mobileOpen}
        onClose={handleDrawerClose}
        ModalProps={{ keepMounted: true }}
        sx={{
          display: { xs: 'block', md: 'none' },
          '& .MuiDrawer-paper': {
            boxSizing: 'border-box',
            width: responsiveDrawerWidth,
            borderRadius: 0,
            bgcolor: drawerBg,
          },
        }}
      >
        {drawer}
      </Drawer>
    </>
  );
}

AuthNavbar.propTypes = {
  overlay: PropTypes.bool,
};

export default AuthNavbar;
