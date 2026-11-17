import { useEffect, useState } from 'react';
import { Box, CircularProgress, Paper } from '@mui/material';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useLicense } from '../contexts/LicenseContext';
import { isCustomerRole } from '../api/roles';
import LicenseExpired from '../components/LicenseExpired';
import { useCapstone } from '../config/capstone';
import { resolveAppUser } from '../utils/resolveAppUser';

const licensePaperSx = {
  width: '100%',
  maxWidth: 440,
  p: { xs: 3, sm: 4 },
  borderRadius: 3,
  borderColor: 'divider',
  bgcolor: 'background.paper',
  boxShadow: '0 12px 32px rgba(15, 23, 42, 0.08)',
};

function LicenseExpiredPage() {
  const navigate = useNavigate();
  const { currentUser, loading: authLoading } = useAuth();
  const {
    licenseProfile,
    isLicensed,
    isExpired,
    loading: licenseLoading,
    statusReady,
    refreshLicense,
    clearLicense,
  } = useLicense();
  const { isCapstone } = useCapstone();
  const [refreshing, setRefreshing] = useState(false);
  const [checkingRole, setCheckingRole] = useState(true);

  useEffect(() => {
    if (isCapstone) {
      navigate(currentUser ? '/dashboard' : '/login', { replace: true });
      return;
    }

    if (!authLoading && !currentUser) {
      navigate('/login', { replace: true });
    }
  }, [authLoading, currentUser, navigate, isCapstone]);

  useEffect(() => {
    if (!currentUser?.uid || licenseLoading || !statusReady || !isExpired || isLicensed) {
      setCheckingRole(false);
      return undefined;
    }

    let cancelled = false;
    setCheckingRole(true);

    resolveAppUser(currentUser)
      .then((user) => {
        if (cancelled) return;
        if (isCustomerRole(user?.role)) {
          navigate('/maintenance', { replace: true });
        }
      })
      .finally(() => {
        if (!cancelled) setCheckingRole(false);
      });

    return () => {
      cancelled = true;
    };
  }, [currentUser, isExpired, isLicensed, licenseLoading, statusReady, navigate]);

  useEffect(() => {
    if (licenseLoading || !statusReady) return;
    if (isLicensed) {
      navigate('/dashboard', { replace: true });
      return;
    }
    if (!isExpired) {
      navigate('/license', { replace: true });
    }
  }, [isLicensed, isExpired, licenseLoading, statusReady, navigate]);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      const access = await refreshLicense({ live: true });
      if (access?.licensed) {
        navigate('/dashboard', { replace: true });
      }
    } finally {
      setRefreshing(false);
    }
  };

  const handleBackToLicense = () => {
    clearLicense();
    navigate('/license', { replace: true });
  };

  if (authLoading || licenseLoading || !statusReady || checkingRole || !currentUser || !isExpired) {
    return (
      <Box
        sx={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          bgcolor: '#f4f6f8',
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
        bgcolor: '#f4f6f8',
        px: 2,
        py: 4,
      }}
    >
      <Paper elevation={0} variant="outlined" sx={licensePaperSx}>
        <LicenseExpired
          license={licenseProfile}
          onRefresh={handleRefresh}
          onBackToLicense={handleBackToLicense}
          refreshing={refreshing}
        />
      </Paper>
    </Box>
  );
}

export default LicenseExpiredPage;
