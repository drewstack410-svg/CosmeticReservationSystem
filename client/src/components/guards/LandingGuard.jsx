import { Navigate, useLocation } from 'react-router-dom';
import PropTypes from 'prop-types';
import { Box, CircularProgress } from '@mui/material';
import { useLicense } from '../../contexts/LicenseContext';
import { isLandingPageEnabled } from '../../api/license';
import { useCapstone } from '../../config/capstone';

function LandingGuard({ children }) {
  const location = useLocation();
  const { licenseProfile, statusReady } = useLicense();
  const { isCapstone, licensingEnabled } = useCapstone();

  if (isCapstone || !licensingEnabled) {
    return children;
  }

  // Wait only for the first settled license status — not silent background polls.
  if (!statusReady) {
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

  if (licenseProfile && !isLandingPageEnabled(licenseProfile)) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  return children;
}

LandingGuard.propTypes = {
  children: PropTypes.node.isRequired,
};

export default LandingGuard;
