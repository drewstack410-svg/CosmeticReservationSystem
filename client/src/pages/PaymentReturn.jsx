import { useEffect, useMemo, useState } from 'react';
import { Link as RouterLink, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Paper,
  Stack,
  Typography,
} from '@mui/material';
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline';
import { finalizeAppointmentPayment } from '../api/payments';
import { useAuth } from '../contexts/AuthContext';
import { palette } from '../theme/colors';

function PaymentReturnPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { currentUser, loading: authLoading } = useAuth();
  const [status, setStatus] = useState('loading');
  const [message, setMessage] = useState('Confirming your payment…');
  const [appointmentId, setAppointmentId] = useState('');

  const paymentIntentId = useMemo(() => {
    return (
      searchParams.get('payment_intent_id')
      || searchParams.get('paymentIntentId')
      || ''
    ).trim();
  }, [searchParams]);

  useEffect(() => {
    if (authLoading) return undefined;
    if (!currentUser) {
      navigate('/login', {
        replace: true,
        state: { from: `/payment/return${window.location.search}` },
      });
      return undefined;
    }
    if (!paymentIntentId) {
      setStatus('error');
      setMessage('Missing payment reference. If you completed payment, check Appointments shortly.');
      return undefined;
    }

    let cancelled = false;

    (async () => {
      try {
        const result = await finalizeAppointmentPayment({ paymentIntentId });
        if (cancelled) return;
        setAppointmentId(result?.appointmentId || '');
        setStatus('success');
        setMessage(
          result?.alreadyFulfilled
            ? 'Payment already recorded. Your appointment is booked.'
            : 'Payment received. Your appointment is booked.',
        );
      } catch (err) {
        if (cancelled) return;
        const text = err?.message || 'Payment could not be confirmed yet.';
        // PayMongo may still be settling — webhook can fulfill later
        if (/not completed yet/i.test(text)) {
          setStatus('pending');
          setMessage('Payment is still processing. We will confirm your appointment shortly.');
        } else {
          setStatus('error');
          setMessage(text);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [authLoading, currentUser, navigate, paymentIntentId]);

  const icon = status === 'success'
    ? <CheckCircleOutlineIcon sx={{ fontSize: 56, color: 'success.main' }} />
    : status === 'error'
      ? <ErrorOutlineIcon sx={{ fontSize: 56, color: 'error.main' }} />
      : <CircularProgress size={48} />;

  return (
    <Box
      sx={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        p: 3,
        bgcolor: palette.background,
      }}
    >
      <Paper
        elevation={0}
        sx={{
          width: '100%',
          maxWidth: 460,
          p: { xs: 3, sm: 4 },
          borderRadius: 3,
          border: `1px solid ${palette.border}`,
          textAlign: 'center',
        }}
      >
        <Stack spacing={2} alignItems="center">
          {icon}
          <Typography variant="h5" fontWeight={700}>
            {status === 'loading' && 'Confirming payment'}
            {status === 'success' && 'Payment successful'}
            {status === 'pending' && 'Payment processing'}
            {status === 'error' && 'Payment issue'}
          </Typography>
          <Typography variant="body2" color="text.secondary">
            {message}
          </Typography>

          {status !== 'loading' ? (
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} sx={{ width: '100%', pt: 1 }}>
              {appointmentId ? (
                <Button
                  fullWidth
                  variant="contained"
                  component={RouterLink}
                  to={`/dashboard/appointments/${appointmentId}`}
                >
                  View appointment
                </Button>
              ) : null}
              <Button
                fullWidth
                variant={appointmentId ? 'outlined' : 'contained'}
                component={RouterLink}
                to="/dashboard"
              >
                Back to dashboard
              </Button>
            </Stack>
          ) : null}

          {status === 'error' && paymentIntentId ? (
            <Alert severity="info" sx={{ width: '100%', textAlign: 'left' }}>
              If money was deducted, wait a moment then open Appointments — the webhook may still confirm the booking.
            </Alert>
          ) : null}
        </Stack>
      </Paper>
    </Box>
  );
}

export default PaymentReturnPage;
