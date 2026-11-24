import { Navigate } from 'react-router-dom';
import PropTypes from 'prop-types';
import { Box, CircularProgress } from '@mui/material';
import { useLicense } from '../../contexts/LicenseContext';
import { hasDownloadPage, isDownloadAppEnabled } from '../../api/license';
import { useCapstone } from '../../config/capstone';

function DownloadGuard({ children }) {
  const { licenseProfile, statusReady } = useLicense();
  const { isCapstone } = useCapstone();

  // Capstone demos always expose the download page (server-hosted installers).
  if (isCapstone) {
    return children;
  }

  if (!statusReady) {
    return (
      <Box
        sx={{
          minHeight: '95vh',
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

  if (!hasDownloadPage(licenseProfile) || !isDownloadAppEnabled(licenseProfile)) {
    return <Navigate to="/" replace />;
  }

  return children;
}

DownloadGuard.propTypes = {
  children: PropTypes.node.isRequired,
};

export default DownloadGuard;
