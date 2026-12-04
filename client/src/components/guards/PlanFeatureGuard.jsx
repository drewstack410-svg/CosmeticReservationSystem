import { Navigate, useLocation } from 'react-router-dom';
import PropTypes from 'prop-types';
import { Box, CircularProgress } from '@mui/material';
import { useLicense } from '../../contexts/LicenseContext';
import { useCapstone } from '../../config/capstone';
import { isPlanFeatureEnabled } from '../../api/license';

/**
 * Gate a route by DrewStack plan limitation name.
 * Missing limitation → allow. Capstone → allow.
 */
function PlanFeatureGuard({ feature, children, fallback = '/login' }) {
  const location = useLocation();
  const { isCapstone, licensingEnabled } = useCapstone();
  const { licenseProfile, statusReady, loading } = useLicense();

  if (isCapstone || !licensingEnabled) {
    return children;
  }

  if (!statusReady || loading) {
    return (
      <Box
        sx={{
          minHeight: '40vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <CircularProgress />
      </Box>
    );
  }

  if (licenseProfile && !isPlanFeatureEnabled(licenseProfile, feature)) {
    return <Navigate to={fallback} replace state={{ from: location.pathname }} />;
  }

  return children;
}

PlanFeatureGuard.propTypes = {
  feature: PropTypes.string.isRequired,
  children: PropTypes.node.isRequired,
  fallback: PropTypes.string,
};

export default PlanFeatureGuard;
