import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Box, Button } from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import AuthBrandPanel from '../panels/AuthBrandPanel';
import { useLicense } from '../../contexts/LicenseContext';
import { useCompany } from '../../contexts/CompanyProvider';
import { isLandingPageEnabled } from '../../api/license';
import { useLandingTheme } from '../../hooks/useLandingTheme';
import {
  AUTH_BRAND_PANEL_WIDTH,
  AUTH_FORM_PANEL_WIDTH,
} from '../../theme/authLayout';

const PANEL_TRANSITION = 'left 0.65s cubic-bezier(0.4, 0, 0.2, 1), right 0.65s cubic-bezier(0.4, 0, 0.2, 1)';

function AuthLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const { licenseProfile } = useLicense();
  const { company } = useCompany();
  const { colors } = useLandingTheme();
  const isSignup = location.pathname === '/signup';
  const showBackButton = isSignup || isLandingPageEnabled(licenseProfile);
  const formEnterX = isSignup ? -28 : 28;

  return (
    <Box
      sx={{
        minHeight: '100vh',
        bgcolor: colors.cream,
        position: 'relative',
        overflow: 'hidden',
      }}
    >
      <Box
        sx={{
          position: 'absolute',
          top: { xs: 16, sm: 20 },
          left: { xs: 16, sm: 24 },
          zIndex: 10,
        }}
      >
        {showBackButton && (
          <Button
            startIcon={<ArrowBackIcon />}
            onClick={() => navigate('/')}
            sx={{
              color: !isSignup ? { xs: colors.charcoal, md: colors.onInk } : colors.charcoal,
              fontWeight: 500,
              letterSpacing: '0.04em',
              borderRadius: 0,
              bgcolor: { xs: `${colors.warmWhite}d9`, md: 'transparent' },
              backdropFilter: { xs: 'blur(8px)', md: 'none' },
              '&:hover': {
                bgcolor: !isSignup
                  ? { xs: colors.blush, md: `${colors.onInk}1f` }
                  : colors.blush,
                color: !isSignup
                  ? { xs: colors.charcoal, md: colors.onInk }
                  : colors.charcoal,
              },
            }}
          >
            Back
          </Button>
        )}
      </Box>

      <Box
        sx={{
          display: { xs: 'none', md: 'flex' },
          position: 'absolute',
          top: 0,
          bottom: 0,
          width: { md: AUTH_BRAND_PANEL_WIDTH },
          left: isSignup ? 'auto' : 0,
          right: isSignup ? 0 : 'auto',
          overflow: 'hidden',
          transition: PANEL_TRANSITION,
        }}
      >
        <AuthBrandPanel ads={company.authAds} legacyProfile={company} />
      </Box>

      <Box
        sx={{
          display: 'flex',
          flexDirection: 'column',
          position: { md: 'absolute' },
          top: 0,
          bottom: 0,
          left: { md: isSignup ? 0 : AUTH_BRAND_PANEL_WIDTH },
          right: { md: isSignup ? AUTH_BRAND_PANEL_WIDTH : 0 },
          width: { xs: '100%', md: AUTH_FORM_PANEL_WIDTH },
          minHeight: '100vh',
          transition: PANEL_TRANSITION,
          bgcolor: { xs: colors.cream, md: colors.warmWhite },
          borderLeft: { md: isSignup ? 'none' : `1px solid ${colors.divider}` },
          borderRight: { md: isSignup ? `1px solid ${colors.divider}` : 'none' },
        }}
      >
        <Box
          sx={{
            flex: 1,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            px: { xs: 2, sm: 3 },
            pt: { xs: 8, sm: 9, md: 4 },
            pb: { xs: 4, sm: 6 },
          }}
        >
          <Box
            key={location.pathname}
            sx={{
              width: '100%',
              maxWidth: 440,
              animation: 'authFormIn 0.55s cubic-bezier(0.4, 0, 0.2, 1) both',
              '@keyframes authFormIn': {
                from: {
                  opacity: 0,
                  transform: `translateX(${formEnterX}px)`,
                },
                to: {
                  opacity: 1,
                  transform: 'translateX(0)',
                },
              },
            }}
          >
            <Outlet />
          </Box>
        </Box>
      </Box>
    </Box>
  );
}

export default AuthLayout;
