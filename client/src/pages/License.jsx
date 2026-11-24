import { useEffect, useState } from 'react';
import {
  Box,
  Button,
  CircularProgress,
  Paper,
  Stack,
  Typography,
} from '@mui/material';
import DevicesOther from '@mui/icons-material/DevicesOther';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useLicense } from '../contexts/LicenseContext';
import { isCustomerRole } from '../api/roles';
import { useCapstone } from '../config/capstone';
import MessageDialog from '../components/dialogs/MessageDialog';
import NewSystemButton from '../components/buttons/NewSystemButton';
import LicenseActivateQr from '../components/LicenseActivateQr';
import { resolveAppUser } from '../utils/resolveAppUser';
import {
  formatLimitationValue,
  getLicenseLimitations,
  takeOverLicenseSession,
} from '../api/license';

function resolvePostLicensePath(from, { success } = {}) {
  if (typeof from === 'string' && from.startsWith('/')) {
    return from;
  }
  if (from?.pathname) {
    return `${from.pathname}${from.search || ''}${from.hash || ''}`;
  }
  return success ? '/dashboard/licensing' : '/dashboard';
}

function statusCopy({
  notOnSeatList,
  deviceLimitFull,
  awaitingActivation,
  email,
  systemName,
  licenseProfile,
}) {
  if (notOnSeatList) {
    return {
      title: 'Email not authorized',
      body: `Ask the owner to add ${email || 'this email'} in DrewStack → My Subscriptions.`,
    };
  }
  if (deviceLimitFull) {
    const slots = licenseProfile?.loginSlots ?? licenseProfile?.seatActivationCount ?? 0;
    return {
      title: 'Device limit is full',
      body: `All ${slots} login slot${slots === 1 ? '' : 's'} for ${email || 'this email'} are still marked in use. If you already signed out, continue on this device to free the old slot.`,
    };
  }
  if (awaitingActivation) {
    return {
      title: 'Device not activated',
      body: `${systemName} is active. Scan the QR with DrewStack to unlock the dashboard.`,
    };
  }
  return {
    title: 'No license access',
    body: 'No active subscription found for this email. Status updates automatically.',
  };
}

function License() {
  const navigate = useNavigate();
  const location = useLocation();
  const { currentUser, token, loading: authLoading } = useAuth();
  const {
    isLicensed,
    isExpired,
    awaitingActivation,
    notOnSeatList,
    deviceLimitFull,
    licenseProfile,
    loading,
    statusReady,
    error: licenseError,
    refreshLicense,
  } = useLicense();
  const { isCapstone } = useCapstone();
  const [errorDismissed, setErrorDismissed] = useState(false);
  const [takingOver, setTakingOver] = useState(false);
  const [takeOverError, setTakeOverError] = useState('');
  const [isEndUser, setIsEndUser] = useState(false);
  const [roleReady, setRoleReady] = useState(false);

  useEffect(() => {
    if (isCapstone) {
      navigate(currentUser ? '/dashboard' : '/login', { replace: true });
    }
  }, [currentUser, navigate, isCapstone]);

  useEffect(() => {
    if (!authLoading && !currentUser) {
      navigate('/login', { replace: true });
    }
  }, [authLoading, currentUser, navigate]);

  useEffect(() => {
    if (!currentUser?.uid) {
      setIsEndUser(false);
      setRoleReady(false);
      return undefined;
    }

    let cancelled = false;
    resolveAppUser(currentUser)
      .then((user) => {
        if (cancelled) return;
        const endUser = isCustomerRole(user?.role);
        setIsEndUser(endUser);
        setRoleReady(true);
        if (endUser) {
          navigate('/maintenance', { replace: true });
        }
      })
      .catch(() => {
        if (!cancelled) {
          setIsEndUser(false);
          setRoleReady(true);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [currentUser, navigate]);

  useEffect(() => {
    if (!statusReady || loading) return;
    if (isLicensed) {
      navigate(resolvePostLicensePath(location.state?.from, { success: true }), { replace: true });
    }
  }, [isLicensed, navigate, location.state?.from, statusReady, loading]);

  useEffect(() => {
    if (!statusReady || loading) return;
    if (isExpired) {
      navigate('/license-expired', { replace: true });
    }
  }, [isExpired, navigate, statusReady, loading]);

  if (
    authLoading
    || !currentUser
    || !roleReady
    || isEndUser
    || !statusReady
    || (loading && !licenseProfile && !notOnSeatList && !awaitingActivation && !deviceLimitFull)
  ) {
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

  const handleUseThisDevice = async () => {
    if (!token || takingOver) return;
    setTakingOver(true);
    setTakeOverError('');
    try {
      const result = await takeOverLicenseSession({ token });
      if (!result.licensed) {
        throw new Error('This device still could not take a login slot.');
      }
      await refreshLicense({ silent: false, live: false });
    } catch (err) {
      setTakeOverError(err?.message || 'Could not free the login slot.');
    } finally {
      setTakingOver(false);
    }
  };

  const email = String(currentUser.email || '').trim();
  const systemName = licenseProfile?.systemName || licenseProfile?.systemDetails?.name || 'Cosmetic Reservation System';
  const planName = licenseProfile?.plan || licenseProfile?.planDetails?.name || '';
  const { title, body } = statusCopy({
    notOnSeatList,
    deviceLimitFull,
    awaitingActivation,
    email,
    systemName,
    licenseProfile,
  });
  const showAccount = Boolean(email || planName || licenseProfile?.ownerEmail);
  const twoColumn = Boolean(awaitingActivation);
  const limitations = getLicenseLimitations(licenseProfile);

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
      <Paper
        elevation={0}
        variant="outlined"
        sx={{
          width: '100%',
          maxWidth: twoColumn ? 860 : 440,
          p: { xs: 3, sm: 4 },
          borderRadius: 3,
          borderColor: 'divider',
          bgcolor: 'background.paper',
          boxShadow: '0 12px 32px rgba(15, 23, 42, 0.08)',
        }}
      >
        <Stack spacing={3} alignItems="stretch">
          <Stack spacing={1.5} alignItems="center" textAlign="center">
            <Box
              sx={{
                width: 56,
                height: 56,
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                bgcolor: 'rgba(211, 47, 47, 0.08)',
                color: 'error.main',
              }}
            >
              <DevicesOther sx={{ fontSize: 30 }} />
            </Box>
            <Box>
              <Typography variant="h5" fontWeight={700} gutterBottom>
                {title}
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.55, maxWidth: 520, mx: 'auto' }}>
                {body}
              </Typography>
            </Box>
          </Stack>

          <MessageDialog
            open={Boolean(licenseError) && !errorDismissed}
            severity="error"
            message={licenseError}
            onClose={() => setErrorDismissed(true)}
          />

          {twoColumn ? (
            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: { xs: '1fr', md: 'minmax(0, 1fr) minmax(0, 1.15fr)' },
                gap: 2,
                alignItems: 'stretch',
              }}
            >
              {showAccount ? (
                <Box
                  sx={{
                    p: 2,
                    borderRadius: 2,
                    bgcolor: 'action.hover',
                    border: '1px solid',
                    borderColor: 'divider',
                    height: '100%',
                  }}
                >
                  <Stack spacing={1.25}>
                    <Typography variant="subtitle2" fontWeight={700}>
                      Account
                    </Typography>
                    {email ? (
                      <Box>
                        <Typography variant="caption" color="text.secondary" display="block">
                          Signed in
                        </Typography>
                        <Typography variant="body2" fontWeight={700} sx={{ wordBreak: 'break-all' }}>
                          {email}
                        </Typography>
                      </Box>
                    ) : null}
                    {licenseProfile?.ownerEmail ? (
                      <Box>
                        <Typography variant="caption" color="text.secondary" display="block">
                          Owner
                        </Typography>
                        <Typography variant="body2" fontWeight={600} sx={{ wordBreak: 'break-all' }}>
                          {licenseProfile.ownerEmail}
                        </Typography>
                      </Box>
                    ) : null}
                    {planName ? (
                      <Box>
                        <Typography variant="caption" color="text.secondary" display="block">
                          Plan
                        </Typography>
                        <Typography variant="body2" fontWeight={600}>
                          {planName}
                        </Typography>
                      </Box>
                    ) : null}
                    {limitations.length > 0 ? (
                      <Box>
                        <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 0.75 }}>
                          Plan limitations
                        </Typography>
                        <Stack spacing={0.5}>
                          {limitations.map((item) => (
                            <Typography
                              key={`${item.name}-${String(item.value)}`}
                              variant="body2"
                              sx={{ display: 'flex', justifyContent: 'space-between', gap: 1 }}
                            >
                              <Box component="span" color="text.secondary">{item.name}</Box>
                              <Box component="span" fontWeight={600}>{formatLimitationValue(item)}</Box>
                            </Typography>
                          ))}
                        </Stack>
                      </Box>
                    ) : null}
                  </Stack>
                </Box>
              ) : (
                <Box />
              )}

              <Box
                sx={{
                  p: 2,
                  borderRadius: 2,
                  border: '1px solid',
                  borderColor: 'divider',
                  bgcolor: 'background.paper',
                  height: '100%',
                }}
              >
                <LicenseActivateQr
                  dense
                  compact
                  title="Scan to activate"
                  enabled
                />
              </Box>
            </Box>
          ) : (
            <>
              {showAccount ? (
                <Box
                  sx={{
                    width: '100%',
                    p: 1.75,
                    borderRadius: 2,
                    bgcolor: 'action.hover',
                    border: '1px solid',
                    borderColor: 'divider',
                  }}
                >
                  <Stack spacing={1}>
                    {email ? (
                      <Box>
                        <Typography variant="caption" color="text.secondary" display="block">
                          Signed in
                        </Typography>
                        <Typography variant="body2" fontWeight={700} sx={{ wordBreak: 'break-all' }}>
                          {email}
                        </Typography>
                      </Box>
                    ) : null}
                    {licenseProfile?.ownerEmail ? (
                      <Box>
                        <Typography variant="caption" color="text.secondary" display="block">
                          Owner
                        </Typography>
                        <Typography variant="body2" fontWeight={600} sx={{ wordBreak: 'break-all' }}>
                          {licenseProfile.ownerEmail}
                        </Typography>
                      </Box>
                    ) : null}
                    {planName ? (
                      <Box>
                        <Typography variant="caption" color="text.secondary" display="block">
                          Plan
                        </Typography>
                        <Typography variant="body2" fontWeight={600}>
                          {planName}
                        </Typography>
                      </Box>
                    ) : null}
                    {limitations.length > 0 ? (
                      <Box>
                        <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 0.75 }}>
                          Plan limitations
                        </Typography>
                        <Stack spacing={0.5}>
                          {limitations.map((item) => (
                            <Typography
                              key={`${item.name}-${String(item.value)}`}
                              variant="body2"
                              sx={{ display: 'flex', justifyContent: 'space-between', gap: 1 }}
                            >
                              <Box component="span" color="text.secondary">{item.name}</Box>
                              <Box component="span" fontWeight={600}>{formatLimitationValue(item)}</Box>
                            </Typography>
                          ))}
                        </Stack>
                      </Box>
                    ) : null}
                  </Stack>
                </Box>
              ) : null}
            </>
          )}

          <Stack spacing={1.25} sx={{ width: '100%' }}>
            {deviceLimitFull ? (
              <Button
                variant="contained"
                fullWidth
                disabled={takingOver || !token}
                onClick={handleUseThisDevice}
              >
                {takingOver ? 'Freeing login slot…' : 'Use this device'}
              </Button>
            ) : null}
            {takeOverError ? (
              <Typography variant="body2" color="error" textAlign="center">
                {takeOverError}
              </Typography>
            ) : null}
            <NewSystemButton fullWidth />
            <Button variant="text" onClick={() => navigate('/')}>
              Back to home
            </Button>
          </Stack>
        </Stack>
      </Paper>
    </Box>
  );
}

export default License;
