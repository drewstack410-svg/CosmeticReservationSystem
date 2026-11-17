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
  Divider,
  useScrollTrigger,
} from '@mui/material';
import MenuIcon from '@mui/icons-material/Menu';
import CloseIcon from '@mui/icons-material/Close';
import { useNavigate, useLocation } from 'react-router-dom';
import PropTypes from 'prop-types';
import Logo from './Logo';
import { useLicense } from '../contexts/LicenseContext';
import { useCapstone } from '../config/capstone';
import { getPublicNavLinks } from '../config/publicNavLinks';
import { navigateToPublicLink } from '../utils/publicNavigation';
import { drawerWidth as responsiveDrawerWidth } from '../theme/responsive';
import { palette } from '../theme/colors';
import { useThemePaletteVersion } from '../contexts/ThemePaletteProvider';
import { useLandingTheme } from '../hooks/useLandingTheme';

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
  label,
  path,
  isActive,
  onNavigate,
  colors,
  navLinkSx,
  useLandingPalette,
}) {
  const activeColor = useLandingPalette ? palette.navbarTextActive : colors.roseGold;
  const textColor = useLandingPalette ? palette.navbarText : colors.charcoal;

  return (
    <Button
      variant="text"
      disableRipple
      onClick={() => onNavigate(path)}
      sx={{
        ...navLinkSx,
        color: isActive ? activeColor : textColor,
        fontWeight: isActive ? 600 : 500,
        borderBottomColor: isActive ? activeColor : 'transparent',
        '&:hover': {
          bgcolor: 'transparent',
          background: 'none',
          color: activeColor,
          borderBottomColor: activeColor,
        },
      }}
    >
      {label}
    </Button>
  );
}

NavLink.propTypes = {
  label: PropTypes.string.isRequired,
  path: PropTypes.string.isRequired,
  isActive: PropTypes.bool.isRequired,
  onNavigate: PropTypes.func.isRequired,
  colors: PropTypes.object.isRequired,
  navLinkSx: PropTypes.object.isRequired,
  useLandingPalette: PropTypes.bool,
};

function AuthNavbar({ overlay = false }) {
  const { colors, navLinkSx, navCtaSx } = useLandingTheme();
  const themePaletteVersion = useThemePaletteVersion();
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [activeSection, setActiveSection] = React.useState('');
  const navigate = useNavigate();
  const location = useLocation();
  const { licenseProfile, loading: licenseLoading } = useLicense();
  const { isCapstone } = useCapstone();
  const scrolled = useScrollTrigger({ disableHysteresis: true, threshold: 24 });

  const useLandingPalette = overlay;

  const navLinks = React.useMemo(
    () => getPublicNavLinks(licenseProfile, { licenseLoading, isCapstone }),
    [licenseProfile, licenseLoading, isCapstone],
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

  const shellSx = {
    position: overlay ? 'fixed' : 'sticky',
    top: 0,
    left: 0,
    right: 0,
    zIndex: (theme) => theme.zIndex.appBar + 1,
    px: overlay ? 0 : { xs: 1.5, sm: 2, md: 3 },
    transition: 'top 0.25s ease',
  };

  const barSx = React.useMemo(() => {
    if (useLandingPalette) {
      return {
        borderRadius: 0,
        border: '1px solid',
        borderColor: palette.navbarBorder,
        borderLeft: overlay ? 'none' : undefined,
        borderRight: overlay ? 'none' : undefined,
        bgcolor: palette.navbarBackground,
        backdropFilter: 'blur(14px)',
        WebkitBackdropFilter: 'blur(14px)',
        color: palette.navbarText,
        boxShadow: 'none',
      };
    }

    return {
      borderRadius: 0,
      border: '1px solid',
      borderColor: isElevated ? colors.divider : 'rgba(255, 255, 255, 0.45)',
      borderLeft: overlay ? 'none' : undefined,
      borderRight: overlay ? 'none' : undefined,
      bgcolor: isElevated ? `${colors.warmWhite}f0` : `${colors.warmWhite}d1`,
      backdropFilter: 'blur(16px)',
      WebkitBackdropFilter: 'blur(16px)',
      boxShadow: isElevated
        ? '0 12px 40px rgba(44, 40, 37, 0.08)'
        : '0 4px 24px rgba(44, 40, 37, 0.05)',
      transition: 'background-color 0.25s ease, box-shadow 0.25s ease, border-color 0.25s ease',
    };
  }, [useLandingPalette, themePaletteVersion, overlay, isElevated, colors.divider, colors.warmWhite]);

  const navTextColor = useLandingPalette ? palette.navbarText : colors.charcoal;
  const navMutedColor = useLandingPalette ? palette.navbarText : colors.muted;
  const navActiveColor = useLandingPalette ? palette.navbarTextActive : colors.roseGold;
  const drawerBg = useLandingPalette ? palette.navbarBackground : colors.warmWhite;
  const drawerBorderColor = useLandingPalette ? palette.navbarBorder : colors.divider;

  const drawerLinkSx = (isActive) => ({
    borderRadius: 0,
    py: 1.35,
    borderLeft: '2px solid',
    borderColor: isActive ? navActiveColor : 'transparent',
    pl: 2,
    '&:hover': {
      bgcolor: useLandingPalette ? `${palette.navbarTextActive}12` : colors.blush,
      borderColor: navActiveColor,
      '& .MuiListItemText-primary': { color: navTextColor },
    },
    '&.Mui-selected': {
      bgcolor: useLandingPalette ? `${palette.navbarTextActive}12` : colors.blush,
      borderColor: navActiveColor,
      '& .MuiListItemText-primary': { color: navTextColor, fontWeight: 600 },
      '&:hover': {
        bgcolor: useLandingPalette ? `${palette.navbarTextActive}12` : colors.blush,
        '& .MuiListItemText-primary': { color: navTextColor },
      },
    },
  });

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
          p: 2.5,
          borderBottom: '1px solid',
          borderColor: drawerBorderColor,
          bgcolor: drawerBg,
          color: navTextColor,
        }}
      >
        <Logo
          variant="drawer"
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

      <List sx={{ flexGrow: 1, px: 1.5, py: 2, color: navTextColor }}>
        {navLinks.map((link) => {
          const isActive = link.sectionId
            ? activeSection === link.sectionId
            : location.pathname === link.path;
          return (
            <ListItem key={link.label} disablePadding sx={{ mb: 0.5 }}>
              <ListItemButton
                onClick={() => handleNavigate(link.path)}
                selected={isActive}
                sx={drawerLinkSx(isActive)}
              >
                <ListItemText
                  primary={link.label}
                  primaryTypographyProps={{
                    fontWeight: isActive ? 600 : 500,
                    fontSize: '0.9rem',
                    letterSpacing: '0.06em',
                    textTransform: 'uppercase',
                    color: isActive ? navTextColor : navMutedColor,
                  }}
                />
              </ListItemButton>
            </ListItem>
          );
        })}
      </List>

      <Box sx={{ p: 2.5, pt: 0 }}>
        <Divider sx={{ mb: 2, borderColor: drawerBorderColor }} />
        <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1.25 }}>
          <Button
            fullWidth
            variant="outlined"
            size="large"
            onClick={() => handleNavigate('/login')}
            sx={{
              borderRadius: 0,
              borderColor: drawerBorderColor,
              color: navTextColor,
              letterSpacing: '0.08em',
              textTransform: 'uppercase',
              fontSize: '0.75rem',
              '&:hover': {
                borderColor: navActiveColor,
                bgcolor: useLandingPalette ? `${palette.navbarTextActive}12` : colors.blush,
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
              onClick={() => handleNavigate('/signup')}
              sx={{ ...navCtaSx, width: '100%' }}
            >
              Sign Up
            </Button>
          )}
        </Box>
      </Box>
    </Box>
  );

  const toolbar = (
    <Toolbar
      sx={{
        minHeight: { xs: 56, sm: 64, md: 72 },
        px: { xs: 2, sm: 3, md: 4 },
        gap: 1,
        color: navTextColor,
      }}
    >
      <Box sx={{ display: { xs: 'none', md: 'flex' }, mr: 1 }}>
        <Logo variant="nav" sx={{ color: 'inherit' }} />
      </Box>

      <IconButton
        aria-label="Open menu"
        onClick={handleDrawerToggle}
        sx={{
          display: { xs: 'flex', md: 'none' },
          mr: 0.5,
          color: 'inherit',
        }}
      >
        <MenuIcon />
      </IconButton>

      <Box sx={{ display: { xs: 'flex', md: 'none' }, flexGrow: 1 }}>
        <Logo variant="nav" sx={{ color: 'inherit' }} />
      </Box>

      <Box
        sx={{
          flexGrow: 1,
          display: { xs: 'none', md: 'flex' },
          alignItems: 'center',
          justifyContent: 'center',
          gap: 0.25,
        }}
      >
        {navLinks.map((link) => {
          const isActive = link.sectionId
            ? activeSection === link.sectionId
            : location.pathname === link.path;
          return (
            <NavLink
              key={link.label}
              label={link.label}
              path={link.path}
              isActive={isActive}
              onNavigate={handleNavigate}
              colors={colors}
              navLinkSx={navLinkSx}
              useLandingPalette={useLandingPalette}
            />
          );
        })}
      </Box>

      <Box sx={{ display: { xs: 'none', md: 'flex' }, alignItems: 'center', gap: 1.25 }}>
        <Button
          variant="text"
          disableRipple
          onClick={() => navigate('/login')}
          sx={{
            ...navLinkSx,
            color: navMutedColor,
            borderBottom: '2px solid transparent',
            '&:hover': {
              bgcolor: 'transparent',
              background: 'none',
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
            onClick={() => navigate('/signup')}
            sx={navCtaSx}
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
        anchor="left"
        open={mobileOpen}
        onClose={handleDrawerClose}
        ModalProps={{ keepMounted: true }}
        sx={{
          display: { xs: 'block', md: 'none' },
          '& .MuiDrawer-paper': {
            boxSizing: 'border-box',
            width: responsiveDrawerWidth,
            borderTopRightRadius: 0,
            borderBottomRightRadius: 0,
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
