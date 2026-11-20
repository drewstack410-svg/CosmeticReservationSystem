import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Paper,
  Stack,
  Typography,
} from '@mui/material';
import WorkspacePremiumOutlinedIcon from '@mui/icons-material/WorkspacePremiumOutlined';
import { useAuth } from '../contexts/AuthContext';
import { useCompany } from '../contexts/CompanyProvider';
import {
  createVipMembershipIntent,
  finalizeVipMembershipPayment,
  getPosQrStatus,
  payAppointment,
} from '../api/payments';
import { fetchUser } from '../api/users';
import { VIP_DISCOUNT_AMOUNT } from '../utils/vipDiscount';
import { palette } from '../theme/colors';

const POLL_MS = 3000;

function formatFee(amount) {
  const n = Number(amount);
  if (!Number.isFinite(n)) return '₱0';
  return `₱${n.toLocaleString('en-PH', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`;
}

function VipMembership() {
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const { company } = useCompany();
  const vipFee = Number(company?.vipFee);
  const feeReady = Number.isFinite(vipFee) && vipFee > 0;

  const [userProfile, setUserProfile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [qrImageUrl, setQrImageUrl] = useState('');
  const [paymentIntentId, setPaymentIntentId] = useState('');
  const paidRef = useRef(false);
  const pollRef = useRef(null);

  const isVip = userProfile?.isVip === true;

  const loadProfile = useCallback(async () => {
    if (!currentUser?.uid) {
      setUserProfile(null);
      return;
    }
    try {
      const profile = await fetchUser(currentUser.uid);
      setUserProfile(profile);
    } catch (_) {
      setUserProfile(null);
    }
  }, [currentUser?.uid]);

  useEffect(() => {
    loadProfile();
  }, [loadProfile]);

  const benefits = useMemo(() => ([
    {
      title: `₱${VIP_DISCOUNT_AMOUNT} off bookings`,
      body: `VIP clients get a fixed ₱${VIP_DISCOUNT_AMOUNT} discount on Point of Sale and reservations.`,
    },
    {
      title: 'VIP client status',
      body: 'Your profile is marked VIP so the clinic team recognizes your membership.',
    },
    {
      title: 'Member priority',
      body: 'Enjoy membership perks reserved for VIP clients at Cosmetic Reservation System.',
    },
  ]), []);

  const clearPoll = () => {
    if (pollRef.current) {
      clearInterval(pollRef.current);
      pollRef.current = null;
    }
  };

  useEffect(() => () => clearPoll(), []);

  const activateVip = useCallback(async (intentId) => {
    setChecking(true);
    setError('');
    try {
      const result = await finalizeVipMembershipPayment({ paymentIntentId: intentId });
      await loadProfile();
      setMessage(
        result?.alreadyVip
          ? 'You are already a VIP member.'
          : 'Welcome to VIP. Your membership is active.',
      );
      clearPoll();
      setQrImageUrl('');
      setPaymentIntentId('');
    } catch (err) {
      setError(err.message || 'Could not activate VIP membership');
    } finally {
      setChecking(false);
    }
  }, [loadProfile]);

  const startPayment = async () => {
    if (!feeReady || isVip || loading) return;
    setLoading(true);
    setError('');
    setMessage('');
    paidRef.current = false;
    clearPoll();
    try {
      const intent = await createVipMembershipIntent({
        name: userProfile?.displayName || userProfile?.name || '',
        email: userProfile?.email || currentUser?.email || '',
      });
      const intentId = intent?.paymentIntentId;
      if (!intentId) throw new Error('Failed to start VIP payment');

      const paid = await payAppointment({
        paymentIntentId: intentId,
        paymentMethodType: 'qrph',
        billing: {
          name: userProfile?.displayName || userProfile?.name || 'VIP member',
          email: userProfile?.email || currentUser?.email || '',
          phone: userProfile?.phoneNumber || '',
        },
        doctor: '',
        date: '',
        timeSlot: '',
        service: 'VIP membership',
        email: userProfile?.email || currentUser?.email || '',
        name: userProfile?.displayName || userProfile?.name || 'VIP member',
        source: 'web',
      });

      setPaymentIntentId(intentId);
      setQrImageUrl(paid?.qrImageUrl || '');
      if (paid?.status === 'succeeded') {
        paidRef.current = true;
        await activateVip(intentId);
      }
    } catch (err) {
      setError(err.message || 'Failed to start VIP payment');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!paymentIntentId || paidRef.current) {
      clearPoll();
      return undefined;
    }

    const tick = async () => {
      try {
        const data = await getPosQrStatus(paymentIntentId);
        if (data?.qrImageUrl) setQrImageUrl(data.qrImageUrl);
        if (data?.paid || data?.status === 'succeeded') {
          paidRef.current = true;
          clearPoll();
          await activateVip(paymentIntentId);
        }
      } catch (_) {
        // keep polling
      }
    };

    pollRef.current = setInterval(tick, POLL_MS);
    return () => clearPoll();
  }, [paymentIntentId, activateVip]);

  const checkNow = async () => {
    if (!paymentIntentId || checking) return;
    setChecking(true);
    setError('');
    try {
      const data = await getPosQrStatus(paymentIntentId);
      if (data?.qrImageUrl) setQrImageUrl(data.qrImageUrl);
      if (data?.paid || data?.status === 'succeeded') {
        paidRef.current = true;
        clearPoll();
        await activateVip(paymentIntentId);
      } else {
        setError('Payment not received yet. Scan the QR, then check again.');
      }
    } catch (err) {
      setError(err.message || 'Could not check payment');
    } finally {
      setChecking(false);
    }
  };

  return (
    <Box sx={{ maxWidth: 720, mx: 'auto' }}>
      <Button size="small" onClick={() => navigate('/dashboard')} sx={{ mb: 1.5 }}>
        ← Back to home
      </Button>

      <Paper
        variant="outlined"
        sx={{
          p: { xs: 2.5, sm: 3.5 },
          mb: 2,
          borderRadius: 3,
          borderColor: '#D4A017',
          background: 'linear-gradient(135deg, #1A1A2E 0%, #2D1F0F 100%)',
          color: '#fff',
        }}
      >
        <Typography variant="overline" sx={{ color: '#FFC107', letterSpacing: 1.4, fontWeight: 800 }}>
          VIP
        </Typography>
        <Typography variant="h5" fontWeight={800} sx={{ mt: 0.5, mb: 1 }}>
          Unlock member pricing and recognition
        </Typography>
        <Typography variant="body2" sx={{ color: '#CBD5E1' }}>
          {feeReady
            ? `One-time fee · ${formatFee(vipFee)}`
            : 'VIP membership is not available right now.'}
        </Typography>
      </Paper>

      {error ? <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert> : null}
      {message ? <Alert severity="success" sx={{ mb: 2 }}>{message}</Alert> : null}

      {isVip ? (
        <Alert severity="success" sx={{ mb: 2 }}>
          You are already a VIP member. Enjoy ₱{VIP_DISCOUNT_AMOUNT} off bookings.
        </Alert>
      ) : null}

      <Paper variant="outlined" sx={{ p: 2.5, mb: 2, borderColor: palette.border, borderRadius: 2 }}>
        <Typography variant="subtitle1" fontWeight={700} sx={{ mb: 1.5 }}>
          Benefits
        </Typography>
        <Stack spacing={1.75}>
          {benefits.map((item) => (
            <Stack key={item.title} direction="row" spacing={1.5} alignItems="flex-start">
              <WorkspacePremiumOutlinedIcon sx={{ color: '#B8860B', mt: 0.25 }} />
              <Box>
                <Typography variant="body2" fontWeight={700}>{item.title}</Typography>
                <Typography variant="body2" color="text.secondary">{item.body}</Typography>
              </Box>
            </Stack>
          ))}
        </Stack>
      </Paper>

      {!isVip && feeReady ? (
        <Paper variant="outlined" sx={{ p: 2.5, borderColor: palette.border, borderRadius: 2 }}>
          <Typography variant="subtitle1" fontWeight={700} sx={{ mb: 1 }}>
            Pay with QR Ph
          </Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
            Scan the QR with your banking or e-wallet app to pay {formatFee(vipFee)}.
          </Typography>

          {loading ? (
            <Box sx={{ display: 'flex', justifyContent: 'center', py: 4 }}>
              <CircularProgress />
            </Box>
          ) : null}

          {qrImageUrl ? (
            <Stack spacing={2} alignItems="center">
              <Box
                component="img"
                src={qrImageUrl}
                alt="VIP membership QR"
                sx={{ width: 240, height: 240, objectFit: 'contain', borderRadius: 2 }}
              />
              <Stack direction="row" spacing={1}>
                <Button variant="outlined" onClick={checkNow} disabled={checking}>
                  {checking ? 'Checking…' : 'Check payment'}
                </Button>
              </Stack>
            </Stack>
          ) : (
            <Button
              variant="contained"
              disabled={loading}
              onClick={startPayment}
              sx={{
                bgcolor: '#FFC107',
                color: '#1A1A2E',
                fontWeight: 700,
                '&:hover': { bgcolor: '#FFB300' },
              }}
            >
              Pay {formatFee(vipFee)} & join VIP
            </Button>
          )}
        </Paper>
      ) : null}
    </Box>
  );
}

export default VipMembership;
