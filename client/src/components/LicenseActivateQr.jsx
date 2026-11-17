import { useCallback, useEffect, useMemo, useState } from 'react';
import PropTypes from 'prop-types';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Stack,
  Typography,
} from '@mui/material';
import QrCode2Icon from '@mui/icons-material/QrCode2';
import RefreshIcon from '@mui/icons-material/Refresh';
import { useAuth } from '../contexts/AuthContext';
import {
  fetchLicenseQrChallenge,
  licenseQrImageUrl,
} from '../api/license';

function secondsLeft(expiresAt) {
  if (!expiresAt) return null;
  const end = new Date(expiresAt).getTime();
  if (Number.isNaN(end)) return null;
  return Math.max(0, Math.ceil((end - Date.now()) / 1000));
}

/**
 * DrewStack device activation QR for the subscription / licensing screen.
 * @see LICENSE_QR_INTEGRATION.md
 */
function LicenseActivateQr({
  enabled = true,
  autoRefresh = true,
  title = 'Activate device',
  dense = false,
  compact = false,
}) {
  const { token } = useAuth();
  const [challenge, setChallenge] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [remaining, setRemaining] = useState(null);

  const loadChallenge = useCallback(async () => {
    if (!enabled || !token) return;
    setLoading(true);
    setError('');
    try {
      const data = await fetchLicenseQrChallenge({ token, ttlSeconds: 300 });
      setChallenge(data);
      setRemaining(secondsLeft(data.expiresAt));
    } catch (err) {
      setChallenge(null);
      setRemaining(null);
      setError(err.message || 'Could not mint license QR');
    } finally {
      setLoading(false);
    }
  }, [enabled, token]);

  useEffect(() => {
    if (!enabled || !token) return undefined;
    loadChallenge();
    return undefined;
  }, [enabled, token, loadChallenge]);

  useEffect(() => {
    if (!challenge?.expiresAt) return undefined;
    const tick = () => {
      const left = secondsLeft(challenge.expiresAt);
      setRemaining(left);
      if (autoRefresh && left != null && left <= 0) {
        loadChallenge();
      }
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [challenge?.expiresAt, autoRefresh, loadChallenge]);

  const qrSize = compact ? 168 : dense ? 200 : 260;
  const imageUrl = useMemo(
    () => licenseQrImageUrl(challenge?.qrPayload, qrSize),
    [challenge?.qrPayload, qrSize],
  );

  if (!enabled) return null;

  const mm = remaining != null ? Math.floor(remaining / 60) : null;
  const ss = remaining != null ? remaining % 60 : null;
  const countdown = remaining != null
    ? `${mm}:${String(ss).padStart(2, '0')}`
    : null;

  return (
    <Stack spacing={compact || dense ? 1.25 : 2} sx={{ height: '100%' }}>
      <Stack direction="row" spacing={1} alignItems="flex-start">
        <QrCode2Icon color="primary" sx={{ mt: 0.25 }} />
        <Box sx={{ minWidth: 0, flex: 1 }}>
          <Typography variant="subtitle1" fontWeight={700} lineHeight={1.3}>
            {title}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            DrewStack → Scan QR → Activate
          </Typography>
        </Box>
        <Button
          size="small"
          variant="outlined"
          startIcon={<RefreshIcon />}
          onClick={loadChallenge}
          disabled={loading || !token}
          sx={{ flexShrink: 0 }}
        >
          New QR
        </Button>
      </Stack>

      {error ? (
        <Alert severity="warning" sx={{ py: 0.5 }}>{error}</Alert>
      ) : null}

      {challenge?.warning ? (
        <Alert severity="info" sx={{ py: 0.5 }}>{challenge.warning}</Alert>
      ) : null}

      <Box
        sx={{
          display: 'flex',
          flexDirection: compact ? 'column' : { xs: 'column', sm: 'row' },
          alignItems: compact ? 'stretch' : 'center',
          gap: 1.5,
          p: compact || dense ? 1.25 : 2,
          borderRadius: 2,
          border: compact ? 'none' : '1px solid',
          borderColor: 'divider',
          bgcolor: compact ? 'transparent' : 'background.paper',
          flex: 1,
        }}
      >
        <Box
          sx={{
            width: qrSize,
            height: qrSize,
            mx: compact ? 'auto' : 0,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            bgcolor: '#fff',
            borderRadius: 1,
            border: '1px solid',
            borderColor: 'divider',
            flexShrink: 0,
          }}
        >
          {loading && !imageUrl ? (
            <CircularProgress size={28} />
          ) : imageUrl ? (
            <Box
              component="img"
              src={imageUrl}
              alt="DrewStack license activation QR"
              sx={{ width: '100%', height: '100%', objectFit: 'contain', p: 1 }}
            />
          ) : (
            <Typography variant="caption" color="text.secondary" sx={{ px: 2, textAlign: 'center' }}>
              QR unavailable
            </Typography>
          )}
        </Box>

        <Stack spacing={0.75} sx={{ minWidth: 0, flex: 1, textAlign: compact ? 'center' : 'left' }}>
          <Typography variant="body2" color="text.secondary">
            After scanning, refresh to open the dashboard.
          </Typography>
          {countdown != null ? (
            <Typography variant="body2" fontWeight={700}>
              Expires in {countdown}
              {remaining === 0 ? ' — refreshing…' : ''}
            </Typography>
          ) : null}
          {challenge?.systemName ? (
            <Typography variant="caption" color="text.secondary">
              {challenge.systemName}
            </Typography>
          ) : null}
          {challenge?.source === 'local' ? (
            <Typography variant="caption" color="warning.main">
              Offline QR (DrewStack unreachable).
            </Typography>
          ) : null}
        </Stack>
      </Box>
    </Stack>
  );
}

LicenseActivateQr.propTypes = {
  enabled: PropTypes.bool,
  autoRefresh: PropTypes.bool,
  title: PropTypes.string,
  dense: PropTypes.bool,
  compact: PropTypes.bool,
};

export default LicenseActivateQr;
