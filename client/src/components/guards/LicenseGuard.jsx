import { useEffect, useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import PropTypes from 'prop-types';
import { Box, CircularProgress } from '@mui/material';
import { useAuth } from '../../contexts/AuthContext';
import { useLicense } from '../../contexts/LicenseContext';
import { isCustomerRole } from '../../api/roles';
import { useCapstone } from '../../contexts/CapstoneProvider';
import { resolveAppUser } from '../../utils/resolveAppUser';

function isEndUserRole(roleValue) {
  return isCustomerRole(roleValue);
}

function LicenseGuard({ children }) {
  const location = useLocation();
  const { currentUser, loading: authLoading } = useAuth();
  const { isLicensed, isExpired, loading: licenseLoading, statusReady } = useLicense();
  const { isCapstone } = useCapstone();
  const [checkingRole, setCheckingRole] = useState(false);
  const [isEndUser, setIsEndUser] = useState(false);
  const [roleReady, setRoleReady] = useState(false);

  useEffect(() => {
    if (isCapstone) return undefined;
    if (!currentUser?.uid || isLicensed) {
      setIsEndUser(false);
      setRoleReady(true);
      setCheckingRole(false);
      return undefined;
    }

    let cancelled = false;
    setRoleReady(false);
    setCheckingRole(true);

    resolveAppUser(currentUser)
      .then((user) => {
        if (!cancelled) {
          setIsEndUser(isEndUserRole(user?.role));
          setRoleReady(true);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setIsEndUser(false);
          setRoleReady(true);
        }
      })
      .finally(() => {
        if (!cancelled) setCheckingRole(false);
      });

    return () => {
      cancelled = true;
    };
  }, [currentUser, isLicensed, isCapstone]);

  if (isCapstone) {
    if (authLoading) {
      return (
        <Box
          sx={{
            minHeight: '100vh',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            bgcolor: 'background.default',
          }}
        >
          <CircularProgress />
        </Box>
      );
    }

    if (!currentUser) {
      return <Navigate to="/login" state={{ from: location.pathname }} replace />;
    }

    return children;
  }

  // Keep dashboard mounted during silent polls; block only until first resolve / role known.
  if (
    authLoading
    || (!statusReady && (licenseLoading || !isLicensed))
    || (!isLicensed && currentUser && (checkingRole || !roleReady))
  ) {
    return (
      <Box
        sx={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          bgcolor: 'background.default',
        }}
      >
        <CircularProgress />
      </Box>
    );
  }

  if (!currentUser) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  if (!isLicensed) {
    if (isEndUser) {
      return <Navigate to="/maintenance" replace />;
    }

    if (isExpired) {
      return <Navigate to="/license-expired" replace />;
    }

    return <Navigate to="/license" state={{ from: location.pathname }} replace />;
  }

  return children;
}

LicenseGuard.propTypes = {
  children: PropTypes.node.isRequired,
};

export default LicenseGuard;
