import * as React from 'react';
import PropTypes from 'prop-types';
import AppBar from '@mui/material/AppBar';
import Avatar from '@mui/material/Avatar';
import Box from '@mui/material/Box';
import Divider from '@mui/material/Divider';
import Drawer from '@mui/material/Drawer';
import IconButton from '@mui/material/IconButton';
import List from '@mui/material/List';
import ListItem from '@mui/material/ListItem';
import ListItemButton from '@mui/material/ListItemButton';
import Collapse from '@mui/material/Collapse';
import ListItemIcon from '@mui/material/ListItemIcon';
import ListItemText from '@mui/material/ListItemText';
import MenuIcon from '@mui/icons-material/Menu';
import Skeleton from '@mui/material/Skeleton';
import Toolbar from '@mui/material/Toolbar';
import Tooltip from '@mui/material/Tooltip';
import Typography from '@mui/material/Typography';
import Badge from '@mui/material/Badge';
import { Palette, ExpandLess, ExpandMore, Lock, Groups, Person, Gavel, MedicalServices, EventNote, ChatBubbleOutline, Dashboard as DashboardIcon, PointOfSale, BarChartOutlined } from '@mui/icons-material';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { usePermissions } from '../../contexts/PermissionsContext';
import { fetchUser } from '../../api/users';
import { filterNavItemsByPermissions, filterNavItemsForCapstone, filterNavItemsByPlanFeatures } from '../../utils/dashboardNav';
import { useCapstone } from '../../config/capstone';
import { hasThemeAccess, isCustomerRole } from '../../api/roles';
import { isLicensingUiEnabled } from '../../api/license';
import { useLicense } from '../../contexts/LicenseContext';
import { USER_PROFILE_UPDATED_EVENT } from '../../utils/userProfileEvents';
import Logo from '../Logo';
import SidebarNavSkeleton from '../skeletons/SidebarNavSkeleton';
import NotificationMenu from '../menus/NotificationMenu';
import UserAccountMenu from '../menus/UserAccountMenu';
import LogoutConfirmDialog from '../dialogs/LogoutConfirmDialog';
import { palette } from '../../theme/colors';
import { useThemePaletteVersion } from '../../contexts/ThemePaletteProvider';
import { useLandingTheme } from '../../hooks/useLandingTheme';
import { useCompany } from '../../contexts/CompanyProvider';
import { displayFont } from '../../theme/landing';
import { useChatThreadsRealtime } from '../../hooks/useChatThreadsRealtime';

const drawerWidth = 260;

const navItems = [
  { label: 'Dashboard', path: '/dashboard', icon: <DashboardIcon />, always: true },
  { label: 'Analytics', path: '/dashboard/reports', icon: <BarChartOutlined />, always: true, staffOnly: true, analyticsOnly: true },
  { label: 'Theme', path: '/dashboard/theme', icon: <Palette />, permission: 'theme' },
  // {
  //   label: 'Users',
  //   icon: <People />,
  //   permission: 'user',
  // },
  { label: 'Access', path: '/dashboard/access', icon: <Lock />, permission: 'user' },
  { label: 'Members', path: '/dashboard/staffs', icon: <Groups />, permission: 'user' },
  { label: 'Clients', path: '/dashboard/customers', icon: <Person />, permission: 'user' },
  { label: 'Services', path: '/dashboard/services', icon: <MedicalServices />, permission: 'services' },
  { label: 'Appointments', path: '/dashboard/appointments', icon: <EventNote />, permission: 'appointments' },
  { label: 'Point of Sale', path: '/dashboard/pos', icon: <PointOfSale />, permission: 'pos' },
  { label: 'Messages', path: '/dashboard/messages', icon: <ChatBubbleOutline />, permission: 'messages' },
  { label: 'Legality', path: '/dashboard/legality', icon: <Gavel />, permission: 'theme' },
];

const pageTitles = {
  '/dashboard': 'Dashboard',
  '/dashboard/reports': 'Analytics',
  '/dashboard/theme': 'Theme',
  '/dashboard/services': 'Services',
  '/dashboard/appointments': 'Appointments',
  '/dashboard/pos': 'Point of Sale',
  '/dashboard/messages': 'Messages',
  '/dashboard/legality': 'Legality',
  '/dashboard/access': 'Access',
  '/dashboard/staffs': 'Members',
  '/dashboard/customers': 'Clients',
  '/dashboard/licensing': 'Licensing',
  '/dashboard/settings': 'Settings',
};

function ChatInboxBadge({ children }) {
  const { threads } = useChatThreadsRealtime();
  const unread = threads.reduce(
    (sum, thread) => sum + (Number(thread.staffUnreadCount) || 0),
    0,
  );

  return (
    <Badge badgeContent={unread} color="error" max={99} overlap="circular">
      {children}
    </Badge>
  );
}

ChatInboxBadge.propTypes = {
  children: PropTypes.node,
};

function DashboardLayout({ children, window }) {
  const themePaletteVersion = useThemePaletteVersion();
  const {
    colors,
    dashboardDrawerPaper,
    dashboardDrawerHeader,
    dashboardNavItem,
    dashboardNavChildItem,
  } = useLandingTheme();
  const { company } = useCompany();
  const navigate = useNavigate();
  const location = useLocation();
  const { signOut, currentUser } = useAuth();
  const { permissionKeys, loading: permissionsLoading, permissions, roleKey } = usePermissions();
  const { isCapstone, licensingEnabled } = useCapstone();
  const { licenseProfile } = useLicense();
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [isClosing, setIsClosing] = React.useState(false);
  const [anchorElUser, setAnchorElUser] = React.useState(null);
  const [userProfile, setUserProfile] = React.useState(null);
  const [logoutDialogOpen, setLogoutDialogOpen] = React.useState(false);
  const [signingOut, setSigningOut] = React.useState(false);
  const [userMenuOpen, setUserMenuOpen] = React.useState(() =>
    location.pathname.startsWith('/dashboard/customers')
    || location.pathname.startsWith('/dashboard/staffs')
    || location.pathname === '/dashboard/access',
  );

  React.useEffect(() => {
    if (
      location.pathname.startsWith('/dashboard/customers')
      || location.pathname.startsWith('/dashboard/staffs')
      || location.pathname === '/dashboard/access'
    ) {
      setUserMenuOpen(true);
    }
  }, [location.pathname]);

  React.useEffect(() => {
    const hasUsersNav = navItems.some((item) => item.children);
    if (hasUsersNav && permissionKeys.includes('user')) {
      setUserMenuOpen(true);
    }
  }, [permissionKeys]);

  React.useEffect(() => {
    let isMounted = true;

    const loadProfile = async () => {
      if (!currentUser?.uid) {
        if (isMounted) {
          setUserProfile(null);
        }
        return;
      }

      try {
        const profile = await fetchUser(currentUser.uid);
        if (isMounted) {
          setUserProfile(profile);
        }
      } catch (error) {
        console.error('Failed to load user profile:', error);
      }
    };

    loadProfile();
    globalThis.addEventListener?.(USER_PROFILE_UPDATED_EVENT, loadProfile);

    return () => {
      isMounted = false;
      globalThis.removeEventListener?.(USER_PROFILE_UPDATED_EVENT, loadProfile);
    };
  }, [currentUser]);

  const handleOpenLogoutDialog = () => {
    handleCloseUserMenu();
    setLogoutDialogOpen(true);
  };

  const handleOpenLicensing = () => {
    handleCloseUserMenu();
    navigate('/dashboard/licensing');
  };

  const handleOpenSettings = () => {
    handleCloseUserMenu();
    navigate('/dashboard/settings');
  };

  const showSettingsMenu = hasThemeAccess(permissions);

  const handleOpenProfile = () => {
    handleCloseUserMenu();
    if (!currentUser?.uid) return;

    if (isCustomerRole(userProfile?.role)) {
      navigate(`/dashboard/customers/${currentUser.uid}`);
      return;
    }

    navigate(`/dashboard/staffs/${currentUser.uid}`);
  };

  const handleCloseLogoutDialog = () => {
    if (signingOut) return;
    setLogoutDialogOpen(false);
  };

  const handleConfirmSignOut = async () => {
    setSigningOut(true);
    try {
      await signOut();
      setLogoutDialogOpen(false);
      navigate('/');
    } catch (error) {
      console.error('Failed to sign out:', error);
    } finally {
      setSigningOut(false);
    }
  };

  const handleDrawerClose = () => {
    setIsClosing(true);
    setMobileOpen(false);
  };

  const handleDrawerTransitionEnd = () => {
    setIsClosing(false);
  };

  const handleDrawerToggle = () => {
    if (!isClosing) {
      setMobileOpen(!mobileOpen);
    }
  };

  const handleOpenUserMenu = (event) => {
    setAnchorElUser(event.currentTarget);
  };

  const handleCloseUserMenu = () => {
    setAnchorElUser(null);
  };

  const displayName =
    (userProfile &&
      (userProfile.firstName || userProfile.lastName
        ? `${userProfile.firstName || ''} ${userProfile.lastName || ''}`.trim()
        : userProfile.displayName)) ||
    currentUser?.email ||
    '';

  const roleLabel = userProfile?.role || 'admin';
  const showLicensingMenu = licensingEnabled
    && !isCapstone
    && !isCustomerRole(roleLabel)
    && (!licenseProfile || isLicensingUiEnabled(licenseProfile));

  const avatarLabel =
    displayName?.charAt(0)?.toUpperCase() ||
    currentUser?.email?.charAt(0)?.toUpperCase() ||
    '?';

  const handleNavigation = (path) => {
    navigate(path);
    if (mobileOpen) {
      handleDrawerClose();
    }
  };

  const pageTitle = pageTitles[location.pathname]
    || (location.pathname.startsWith('/dashboard/theme') ? 'Theme' : null)
    || (location.pathname.startsWith('/dashboard/appointments/') ? 'Appointment details' : null)
    || (location.pathname.startsWith('/dashboard/customers/') ? 'Customer profile' : null)
    || (location.pathname.startsWith('/dashboard/staffs/') ? 'Member profile' : null)
    || 'Page';

  const navItemButtonSx = React.useMemo(
    () => dashboardNavItem,
    [themePaletteVersion, dashboardNavItem],
  );

  const drawerPaperSx = React.useMemo(
    () => ({
      ...dashboardDrawerPaper,
      width: drawerWidth,
    }),
    [themePaletteVersion, dashboardDrawerPaper],
  );

  const appBarSx = React.useMemo(
    () => ({
      width: { sm: `calc(100% - ${drawerWidth}px)` },
      ml: { sm: `${drawerWidth}px` },
      bgcolor: palette.navbarBackground,
      color: palette.navbarText,
      borderBottom: `1px solid ${palette.navbarBorder}`,
      backdropFilter: 'blur(14px)',
      WebkitBackdropFilter: 'blur(14px)',
    }),
    [themePaletteVersion],
  );

  const mainSx = React.useMemo(
    () => ({
      flexGrow: 1,
      p: 3,
      width: { sm: `calc(100% - ${drawerWidth}px)` },
      bgcolor: colors.cream,
      minHeight: '100vh',
    }),
    [themePaletteVersion, colors.cream],
  );

  const visibleNavItems = React.useMemo(() => {
    if (permissionsLoading) return [];
    const permitted = filterNavItemsByPermissions(navItems, new Set(permissionKeys), roleKey);
    const withoutCapstone = filterNavItemsForCapstone(permitted, isCapstone);
    return filterNavItemsByPlanFeatures(withoutCapstone, licenseProfile, { isCapstone });
  }, [permissionKeys, permissionsLoading, isCapstone, licenseProfile, roleKey]);

  const renderNavItem = (item) => {
    if (item.children) {
      const isUserSection = item.children.some((child) => {
        if (child.path === '/dashboard/customers') {
          return location.pathname.startsWith('/dashboard/customers');
        }
        if (child.path === '/dashboard/staffs') {
          return location.pathname.startsWith('/dashboard/staffs');
        }
        return location.pathname === child.path;
      });
      return (
        <React.Fragment key={item.label}>
          <ListItem disablePadding sx={{ mb: 0.5 }}>
            <ListItemButton
              onClick={() => setUserMenuOpen((open) => !open)}
              selected={isUserSection}
              sx={navItemButtonSx}
            >
              <ListItemIcon>{item.icon}</ListItemIcon>
              <ListItemText
                primary={item.label}
                primaryTypographyProps={{
                  fontWeight: isUserSection ? 600 : 500,
                  fontSize: '0.9375rem',
                  lineHeight: 1.35,
                }}
              />
              {userMenuOpen ? (
                <ExpandLess sx={{ fontSize: 20, opacity: 0.7 }} />
              ) : (
                <ExpandMore sx={{ fontSize: 20, opacity: 0.7 }} />
              )}
            </ListItemButton>
          </ListItem>
          <Collapse in={userMenuOpen} timeout="auto" unmountOnExit>
            <List disablePadding sx={{ pl: 1, mb: 0.5 }}>
              {item.children.map((child) => {
                const isSelected = child.path === '/dashboard/customers'
                  ? location.pathname.startsWith('/dashboard/customers')
                  : child.path === '/dashboard/staffs'
                    ? location.pathname.startsWith('/dashboard/staffs')
                    : location.pathname === child.path;
                return (
                  <ListItem key={child.path} disablePadding sx={{ mb: 0.35 }}>
                    <ListItemButton
                      onClick={() => handleNavigation(child.path)}
                      selected={isSelected}
                      sx={{
                        ...navItemButtonSx,
                        ...dashboardNavChildItem,
                      }}
                    >
                      <ListItemIcon>{child.icon}</ListItemIcon>
                      <ListItemText
                        primary={child.label}
                        primaryTypographyProps={{
                          fontWeight: isSelected ? 600 : 500,
                          fontSize: '0.875rem',
                          lineHeight: 1.35,
                        }}
                      />
                    </ListItemButton>
                  </ListItem>
                );
              })}
            </List>
          </Collapse>
        </React.Fragment>
      );
    }

    const isSelected =
      item.path === '/dashboard/theme'
        ? location.pathname.startsWith('/dashboard/theme')
        : location.pathname === item.path;

    return (
      <ListItem key={item.path} disablePadding sx={{ mb: 0.5 }}>
        <ListItemButton
          onClick={() => handleNavigation(item.path)}
          selected={isSelected}
          sx={navItemButtonSx}
        >
          <ListItemIcon>
            {item.path === '/dashboard/messages' ? (
              <ChatInboxBadge>{item.icon}</ChatInboxBadge>
            ) : item.icon}
          </ListItemIcon>
          <ListItemText
            primary={item.label}
            primaryTypographyProps={{
              fontWeight: isSelected ? 600 : 500,
              fontSize: '0.9375rem',
              lineHeight: 1.35,
            }}
          />
        </ListItemButton>
      </ListItem>
    );
  };

  const drawer = (
    <Box sx={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <Box sx={{ flexGrow: 1 }}>
        <Box
          sx={{
            ...dashboardDrawerHeader,
            display: 'flex',
            justifyContent: 'center',
            alignItems: 'center',
            py: 2.25,
            px: 1.75,
          }}
        >
          {permissionsLoading ? (
            <Skeleton variant="rounded" width={120} height={48} sx={{ borderRadius: 0 }} />
          ) : (
            <Logo
              variant="drawer"
              to="/dashboard"
              sx={{
                flexDirection: 'column',
                alignItems: 'center',
                textAlign: 'center',
                width: '100%',
                color: colors.charcoal,
                '& span': { fontFamily: displayFont },
              }}
            />
          )}
        </Box>
        <Divider sx={{ borderColor: colors.divider }} />
        {permissionsLoading ? (
          <SidebarNavSkeleton />
        ) : (
          <List sx={{ px: 1, py: 1.5 }}>
            {visibleNavItems.map((item) => renderNavItem(item))}
          </List>
        )}
      </Box>
    </Box>
  );

  const container = window !== undefined ? () => window().document.body : undefined;

  return (
    <Box sx={{ display: 'flex', minHeight: '100vh', bgcolor: colors.cream }}>
      <AppBar
        position="fixed"
        sx={appBarSx}
        elevation={0}
      >
        <Toolbar sx={{ display: 'flex', justifyContent: 'space-between', color: 'inherit' }}>
          <Box sx={{ display: 'flex', alignItems: 'center', color: 'inherit' }}>
            <IconButton
              color="inherit"
              aria-label="open drawer"
              edge="start"
              onClick={handleDrawerToggle}
              sx={{ mr: 2, display: { sm: 'none' }, color: 'inherit' }}
            >
              <MenuIcon />
            </IconButton>
            <Typography
              variant="h6"
              noWrap
              component="div"
              sx={{
                color: 'inherit',
                display: { xs: 'block', sm: 'none' },
                maxWidth: { xs: 180, sm: 'none' },
              }}
            >
              {company.companyName}
            </Typography>
            <Typography
              variant="h6"
              noWrap
              component="div"
              sx={{ color: 'inherit', display: { xs: 'none', sm: 'block' } }}
            >
              {pageTitle}
            </Typography>
          </Box>

          {currentUser && (
            <Box sx={{ flexGrow: 0, display: 'flex', alignItems: 'center' }}>
              <NotificationMenu iconColor="inherit" />
              <Tooltip title="Account settings">
                <IconButton onClick={handleOpenUserMenu} sx={{ p: 0 }}>
                  <Avatar
                    src={userProfile?.photoURL || undefined}
                    sx={{
                      bgcolor: colors.roseGold,
                      color: colors.warmWhite,
                      border: `2px solid ${colors.roseGoldLight}`,
                    }}
                  >
                    {avatarLabel}
                  </Avatar>
                </IconButton>
              </Tooltip>
              <UserAccountMenu
                anchorEl={anchorElUser}
                open={Boolean(anchorElUser)}
                onClose={handleCloseUserMenu}
                displayName={displayName}
                email={currentUser.email}
                roleLabel={roleLabel}
                avatarLabel={avatarLabel}
                photoURL={userProfile?.photoURL}
                onProfile={handleOpenProfile}
                onSettings={handleOpenSettings}
                onLicensing={handleOpenLicensing}
                onSignOut={handleOpenLogoutDialog}
                showSettings={showSettingsMenu}
                showLicensing={showLicensingMenu}
              />
            </Box>
          )}
        </Toolbar>
      </AppBar>
      <Box
        component="nav"
        sx={{ width: { sm: drawerWidth }, flexShrink: { sm: 0 } }}
        aria-label="navigation menu"
      >
        {/* Mobile drawer */}
        <Drawer
          container={container}
          variant="temporary"
          open={mobileOpen}
          onTransitionEnd={handleDrawerTransitionEnd}
          onClose={handleDrawerClose}
          ModalProps={{
            keepMounted: true, // Better open performance on mobile.
          }}
          sx={{
            display: { xs: 'block', sm: 'none' },
            '& .MuiDrawer-paper': drawerPaperSx,
          }}
        >
          {drawer}
        </Drawer>
        {/* Desktop drawer */}
        <Drawer
          variant="permanent"
          sx={{
            display: { xs: 'none', sm: 'block' },
            '& .MuiDrawer-paper': drawerPaperSx,
          }}
          open
        >
          {drawer}
        </Drawer>
      </Box>
      <Box
        component="main"
        sx={mainSx}
      >
        <Toolbar />
        {children}
      </Box>

      <LogoutConfirmDialog
        open={logoutDialogOpen}
        onClose={handleCloseLogoutDialog}
        onConfirm={handleConfirmSignOut}
        loading={signingOut}
      />
    </Box>
  );
}

function Dashboard({ children, window }) {
  return <DashboardLayout window={window}>{children}</DashboardLayout>;
}

Dashboard.propTypes = {
  children: PropTypes.node,
  window: PropTypes.func,
};

export default Dashboard;
