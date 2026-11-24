import { Navigate, useLocation } from 'react-router-dom';
import PropTypes from 'prop-types';
import { Box, CircularProgress } from '@mui/material';
import { useAuth } from '../../contexts/AuthContext';
import { usePermissions } from '../../contexts/PermissionsContext';
import { canAccessDashboardPath, getDefaultDashboardPath } from '../../utils/dashboardNav';
import { useCapstone } from '../../config/capstone';
import { useLicense } from '../../contexts/LicenseContext';

function PermissionGuard({ children, path }) {
  const { currentUser } = useAuth();
  const location = useLocation();
  const { permissions, loading, roleKey } = usePermissions();
  const { isCapstone } = useCapstone();
  const { licenseProfile, statusReady } = useLicense();

  if (loading || (!isCapstone && !statusReady)) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
        <CircularProgress />
      </Box>
    );
  }

  if (!canAccessDashboardPath(location.pathname, permissions, currentUser?.uid, roleKey, isCapstone, licenseProfile)) {
    return <Navigate to={getDefaultDashboardPath()} replace />;
  }

  return children;
}

PermissionGuard.propTypes = {
  children: PropTypes.node.isRequired,
  path: PropTypes.string.isRequired,
};

export default PermissionGuard;
