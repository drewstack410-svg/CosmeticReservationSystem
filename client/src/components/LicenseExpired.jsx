import PropTypes from 'prop-types';
import {
  Box,
  Button,
  Stack,
  Typography,
} from '@mui/material';
import EventBusyIcon from '@mui/icons-material/EventBusy';
import RefreshIcon from '@mui/icons-material/Refresh';
import {
  formatLicenseExpiredOn,
} from '../api/license';
import NewSystemButton from './buttons/NewSystemButton';

function DetailRow({ label, value }) {
  if (!value) return null;

  return (
    <Stack direction="row" justifyContent="space-between" spacing={2}>
      <Typography variant="body2" color="text.secondary">
        {label}
      </Typography>
      <Typography variant="body2" fontWeight={600} textAlign="right">
        {value}
      </Typography>
    </Stack>
  );
}

DetailRow.propTypes = {
  label: PropTypes.string.isRequired,
  value: PropTypes.string,
};

function LicenseExpired({ license, onRefresh, onBackToLicense, refreshing = false }) {
  const systemDetails = license?.systemDetails;
  const planDetails = license?.planDetails;
  const systemName = license?.systemName || systemDetails?.name || 'Your system';
  const planName = license?.plan || planDetails?.name;
  const expiredOn = formatLicenseExpiredOn(license);
  const ownerEmail = String(license?.ownerEmail || '').trim();

  return (
    <Stack spacing={3} alignItems="center" sx={{ width: '100%' }}>
      <Box
        sx={{
          width: 56,
          height: 56,
          borderRadius: '50%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          bgcolor: 'rgba(211, 47, 47, 0.1)',
          color: 'error.main',
        }}
      >
        <EventBusyIcon />
      </Box>

      <Box sx={{ textAlign: 'center' }}>
        <Typography variant="h5" fontWeight={700} gutterBottom>
          Subscription inactive
        </Typography>
        <Typography variant="body2" color="text.secondary">
          Your DrewStack subscription for {systemName} is no longer active. Renew your plan to
          restore dashboard access.
        </Typography>
      </Box>

      <Typography variant="body2" color="warning.main" sx={{ width: '100%', textAlign: 'center' }}>
        Dashboard access is unavailable until the subscription is active again.
      </Typography>

      {(planName || expiredOn || ownerEmail) && (
        <Box
          sx={{
            width: '100%',
            p: 2,
            borderRadius: 2,
            bgcolor: 'action.hover',
            border: '1px solid',
            borderColor: 'divider',
          }}
        >
          <Stack spacing={1}>
            <DetailRow label="System" value={systemName} />
            <DetailRow label="Plan" value={planName} />
            <DetailRow label="Owner email" value={ownerEmail} />
            <DetailRow label="Expired on" value={expiredOn} />
          </Stack>
        </Box>
      )}

      <Stack spacing={2} sx={{ width: '100%' }}>
        <NewSystemButton isExpired fullWidth size="large" />
        <Button
          variant="outlined"
          size="large"
          fullWidth
          startIcon={<RefreshIcon />}
          onClick={onRefresh}
          disabled={refreshing}
        >
          {refreshing ? 'Checking…' : 'Check again'}
        </Button>
        <Button
          variant="text"
          onClick={onBackToLicense}
          disabled={refreshing}
        >
          Back to subscription check
        </Button>
      </Stack>
    </Stack>
  );
}

LicenseExpired.propTypes = {
  license: PropTypes.object,
  onRefresh: PropTypes.func.isRequired,
  onBackToLicense: PropTypes.func.isRequired,
  refreshing: PropTypes.bool,
};

export default LicenseExpired;
