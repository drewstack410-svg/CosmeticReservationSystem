import { useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import {
  Alert,
  Box,
  Button,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Stack,
  Typography,
} from '@mui/material';
import QrCode2Icon from '@mui/icons-material/QrCode2';
import { createPosQrCheckout, getPosQrStatus } from '../../api/payments';
import { formatAppointmentAmount } from '../../utils/appointments';
import { palette } from '../../theme/colors';

const POLL_MS = 3000;

/**
 * PayMongo QR Ph window for POS online checkout (full amount).
 * Same QR Ph flow as mobile online payment.
 * @see https://docs.paymongo.com/docs/payment-acceptance-qr-ph-api
 */
function PosPaymentQrDialog({
  open,
  amount = 0,
  clientName = '',
  clientEmail = '',
  clientPhone = '',
  serviceLabel = '',
  saving = false,
  onClose,
  onConfirmPaid,
}) {
  const [loading, setLoading] = useState(false);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState('');
  const [qrImageUrl, setQrImageUrl] = useState('');
  const [paymentIntentId, setPaymentIntentId] = useState('');
  const [status, setStatus] = useState('');
  const paidRef = useRef(false);
  const pollRef = useRef(null);
  const onConfirmPaidRef = useRef(onConfirmPaid);
  onConfirmPaidRef.current = onConfirmPaid;

  const clearPoll = () => {
    if (pollRef.current) {
      clearInterval(pollRef.current);
      pollRef.current = null;
    }
  };

  useEffect(() => {
    if (!open) {
      clearPoll();
      paidRef.current = false;
      setLoading(false);
      setChecking(false);
      setError('');
      setQrImageUrl('');
      setPaymentIntentId('');
      setStatus('');
      return undefined;
    }

    let cancelled = false;
    paidRef.current = false;

    const start = async () => {
      setLoading(true);
      setError('');
      setQrImageUrl('');
      setPaymentIntentId('');
      setStatus('');
      try {
        const data = await createPosQrCheckout({
          totalAmount: amount,
          name: clientName,
          email: clientEmail,
          phone: clientPhone,
          service: serviceLabel,
        });
        if (cancelled) return;
        setQrImageUrl(data?.qrImageUrl || '');
        setPaymentIntentId(data?.paymentIntentId || '');
        setStatus(data?.status || '');
      } catch (err) {
        if (!cancelled) {
          setError(err.message || 'Failed to create PayMongo QR');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    start();
    return () => {
      cancelled = true;
      clearPoll();
    };
  }, [open, amount, clientName, clientEmail, clientPhone, serviceLabel]);

  useEffect(() => {
    if (!open || !paymentIntentId || paidRef.current) {
      clearPoll();
      return undefined;
    }

    const checkStatus = async () => {
      try {
        const data = await getPosQrStatus(paymentIntentId);
        setStatus(data?.status || '');
        if (data?.qrImageUrl) setQrImageUrl(data.qrImageUrl);
        if (data?.paid || data?.status === 'succeeded') {
          paidRef.current = true;
          clearPoll();
          onConfirmPaidRef.current?.(paymentIntentId);
        }
      } catch {
        // Keep polling; transient network errors should not close the dialog.
      }
    };

    checkStatus();
    pollRef.current = setInterval(checkStatus, POLL_MS);
    return () => clearPoll();
  }, [open, paymentIntentId]);

  const handleCheckNow = async () => {
    if (!paymentIntentId || saving || paidRef.current) return;
    setChecking(true);
    setError('');
    try {
      const data = await getPosQrStatus(paymentIntentId);
      setStatus(data?.status || '');
      if (data?.qrImageUrl) setQrImageUrl(data.qrImageUrl);
      if (data?.paid || data?.status === 'succeeded') {
        paidRef.current = true;
        clearPoll();
        onConfirmPaidRef.current?.(paymentIntentId);
      } else {
        setError('Payment not received yet. Ask the client to scan the QR, then check again.');
      }
    } catch (err) {
      setError(err.message || 'Failed to check payment status');
    } finally {
      setChecking(false);
    }
  };

  const busy = loading || saving || checking;

  return (
    <Dialog
      open={open}
      onClose={busy ? undefined : onClose}
      fullWidth
      maxWidth="xs"
      PaperProps={{ sx: { maxWidth: 360 } }}
    >
      <DialogTitle sx={{ pb: 0.5, pt: 1.5, px: 2 }}>
        PayMongo QR Ph
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.25 }}>
          Short window · scan to pay full amount
        </Typography>
      </DialogTitle>
      <DialogContent dividers sx={{ px: 2, py: 1.5 }}>
        <Stack spacing={1.25} alignItems="center">
          {error ? (
            <Alert severity="error" sx={{ width: '100%', py: 0.5 }}>{error}</Alert>
          ) : null}

          <Box
            sx={{
              width: 200,
              height: 200,
              borderRadius: 1.5,
              border: `2px dashed ${palette.border}`,
              bgcolor: palette.backgroundAlt,
              display: 'grid',
              placeItems: 'center',
              overflow: 'hidden',
            }}
          >
            {loading ? (
              <CircularProgress size={32} />
            ) : qrImageUrl ? (
              <Box
                component="img"
                src={qrImageUrl}
                alt="PayMongo QR Ph"
                sx={{ width: 184, height: 184, objectFit: 'contain', bgcolor: '#fff' }}
              />
            ) : (
              <QrCode2Icon sx={{ fontSize: 40, color: palette.primary }} />
            )}
          </Box>

          <Box sx={{ textAlign: 'center' }}>
            <Typography variant="h6" fontWeight={800} sx={{ color: palette.primary, lineHeight: 1.2 }}>
              {formatAppointmentAmount(amount)}
            </Typography>
            {clientName ? (
              <Typography variant="caption" color="text.secondary" display="block">
                {clientName}
              </Typography>
            ) : null}
            {status ? (
              <Typography variant="caption" color="text.secondary" display="block">
                Status: {status}
              </Typography>
            ) : null}
          </Box>
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 2, py: 1.25 }}>
        <Button onClick={onClose} disabled={busy} size="small">Close</Button>
        <Button
          variant="contained"
          color="success"
          size="small"
          onClick={handleCheckNow}
          disabled={busy || !paymentIntentId}
        >
          {saving ? 'Saving…' : checking ? 'Checking…' : 'Check'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

PosPaymentQrDialog.propTypes = {
  open: PropTypes.bool.isRequired,
  amount: PropTypes.number,
  clientName: PropTypes.string,
  clientEmail: PropTypes.string,
  clientPhone: PropTypes.string,
  serviceLabel: PropTypes.string,
  saving: PropTypes.bool,
  onClose: PropTypes.func.isRequired,
  onConfirmPaid: PropTypes.func.isRequired,
};

export default PosPaymentQrDialog;
