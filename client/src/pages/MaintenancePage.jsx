import { useEffect, useState } from 'react';
import {
  Box,
  Button,
  CircularProgress,
  Paper,
  Stack,
  Typography,
} from '@mui/material';
import BuildCircleOutlinedIcon from '@mui/icons-material/BuildCircleOutlined';
import LogoutIcon from '@mui/icons-material/Logout';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useLicense } from '../contexts/LicenseContext';
import { useCompany } from '../contexts/CompanyProvider';
import { fetchUser } from '../api/users';
import { isCustomerRole } from '../api/roles';
import { useCapstone } from '../config/capstone';
import { brand } from '../theme/brand';
import { palette } from '../theme/colors';

const paperSx = {
  width: '100%',
  maxWidth: 480,
  p: { xs: 3, sm: 4 },
  borderRadius: 3,
  borderColor: palette.border,
  bgcolor: palette.paper,
  boxShadow: '0 12px 32px rgba(15, 23, 42, 0.08)',
};

function MaintenancePage() {
  const navigate = useNavigate();
  const { currentUser, signOut, loading: authLoading } = useAuth();
  const { isLicensed, isExpired, loading: licenseLoading } = useLicense();
  const { isCapstone } = useCapstone();
  const { company } = useCompany();
  const brandName = String(company?.companyName || brand.name || '').trim() || 'Cosmetic Reservation System';
  const [checkingRole, setCheckingRole] = useState(true);
  const [isEndUser, setIsEndUser] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    if (!authLoading && !currentUser) {
      navigate('/login', { replace: true });
    }
  }, [authLoading, currentUser, navigate]);

  useEffect(() => {
    if (isCapstone) {
      navigate(currentUser ? '/dashboard' : '/login', { replace: true });
    }
  }, [currentUser, navigate, isCapstone]);

  useEffect(() => {
    if (isCapstone) return;
    if (licenseLoading) return;
    if (isLicensed) {
      navigate('/dashboard', { replace: true });
    }
  }, [isLicensed, licenseLoading, navigate, isCapstone]);

  useEffect(() => {
    if (isCapstone) {
      setCheckingRole(false);
      return undefined;
    }

    if (!currentUser?.uid || licenseLoading || isLicensed) {
      setCheckingRole(false);
      return undefined;
    }

    let cancelled = false;
    setCheckingRole(true);

    fetchUser(currentUser.uid)
      .then((user) => {
        if (cancelled) return;
        const endUser = isCustomerRole(user?.role);
        setIsEndUser(endUser);
        if (!endUser) {
          navigate(isExpired ? '/license-expired' : '/license', { replace: true });
        }
      })
      .catch(() => {
        if (!cancelled) {
          navigate(isExpired ? '/license-expired' : '/license', { replace: true });
        }
      })
      .finally(() => {
        if (!cancelled) setCheckingRole(false);
      });

    return () => {
      cancelled = true;
    };
  }, [currentUser, isExpired, isLicensed, licenseLoading, navigate, isCapstone]);

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await signOut();
      navigate('/login', { replace: true });
    } catch (error) {
      console.error('Failed to sign out:', error);
    } finally {
      setSigningOut(false);
    }
  };

  if (
    authLoading
    || licenseLoading
    || checkingRole
    || !currentUser
    || isLicensed
    || !isEndUser
  ) {
    return (
      <Box
        sx={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          bgcolor: palette.backgroundAlt,
        }}
      >
        <CircularProgress />
      </Box>
    );
  }

  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        bgcolor: palette.backgroundAlt || '#f4f6f8',
        px: 2,
        py: 4,
      }}
    >
      <Paper elevation={0} variant="outlined" sx={paperSx}>
        <Stack spacing={3} alignItems="center" sx={{ width: '100%' }}>
          <Box
            sx={{
              width: 64,
              height: 64,
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              bgcolor: 'action.hover',
              color: 'primary.main',
            }}
          >
            <BuildCircleOutlinedIcon sx={{ fontSize: 34 }} />
          </Box>

          <Box sx={{ textAlign: 'center' }}>
            <Typography variant="h5" fontWeight={700} gutterBottom>
              System under maintenance
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.65 }}>
              {brandName} is temporarily unavailable right now. Please check back later
              or contact your clinic administrator for assistance.
            </Typography>
          </Box>

          <Button
            variant="contained"
            color="primary"
            size="large"
            fullWidth
            startIcon={<LogoutIcon />}
            onClick={handleSignOut}
            disabled={signingOut}
            sx={{ fontWeight: 600 }}
          >
            {signingOut ? 'Signing out…' : 'Sign out'}
          </Button>
        </Stack>
      </Paper>
    </Box>
  );
}

export default MaintenancePage;
