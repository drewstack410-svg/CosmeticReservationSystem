import { useEffect, useMemo, useState } from 'react';
import PropTypes from 'prop-types';
import {
  Alert,
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  FormControlLabel,
  IconButton,
  InputAdornment,
  InputLabel,
  MenuItem,
  Radio,
  RadioGroup,
  Select,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import {
  computeDiscountPreview,
  hasAppointmentDiscount,
  resolveOriginalTotal,
} from '../../utils/appointmentDiscount';
import { formatAppointmentAmount } from '../../utils/appointments';
import { palette } from '../../theme/colors';

function appointmentOptionLabel(appointment) {
  const client = appointment?.name || 'Client';
  const date = appointment?.date || '—';
  const service = appointment?.service || 'Service';
  return `${client} · ${date} · ${service}`;
}

function SetDiscountDialog({
  open,
  appointment = null,
  appointments = [],
  saving = false,
  onClose,
  onSave,
  onClear,
}) {
  const selectable = useMemo(() => {
    if (appointment?.id) return [appointment];
    return Array.isArray(appointments) ? appointments : [];
  }, [appointment, appointments]);

  const [selectedId, setSelectedId] = useState('');
  const [discountType, setDiscountType] = useState('amount');
  const [discountValue, setDiscountValue] = useState('');
  const [discountNote, setDiscountNote] = useState('');
  const [error, setError] = useState('');

  const selectedAppointment = useMemo(() => {
    if (appointment?.id) return appointment;
    return selectable.find((item) => item.id === selectedId) || null;
  }, [appointment, selectable, selectedId]);

  const originalTotal = selectedAppointment
    ? resolveOriginalTotal(selectedAppointment)
    : 0;

  useEffect(() => {
    if (!open) return;
    setError('');
    if (appointment?.id) {
      setSelectedId(appointment.id);
      setDiscountType(appointment.discountType === 'percent' ? 'percent' : 'amount');
      setDiscountValue(
        appointment.discountValue != null && hasAppointmentDiscount(appointment)
          ? String(appointment.discountValue)
          : '',
      );
      setDiscountNote(String(appointment.discountNote || ''));
    } else {
      setSelectedId('');
      setDiscountType('amount');
      setDiscountValue('');
      setDiscountNote('');
    }
  }, [open, appointment]);

  const preview = useMemo(() => {
    if (!selectedAppointment || discountValue === '') return null;
    try {
      return computeDiscountPreview({
        originalTotal,
        discountType,
        discountValue,
      });
    } catch {
      return null;
    }
  }, [selectedAppointment, originalTotal, discountType, discountValue]);

  const handleSave = async () => {
    setError('');
    if (!selectedAppointment?.id) {
      setError('Select a client appointment.');
      return;
    }
    try {
      const computed = computeDiscountPreview({
        originalTotal,
        discountType,
        discountValue,
      });
      await onSave({
        appointmentId: selectedAppointment.id,
        discountType: computed.discountType,
        discountValue: computed.discountValue,
        discountNote: discountNote.trim(),
      });
    } catch (err) {
      setError(err.message || 'Failed to apply discount');
    }
  };

  const handleClear = async () => {
    if (!selectedAppointment?.id || !onClear) return;
    setError('');
    try {
      await onClear(selectedAppointment.id);
    } catch (err) {
      setError(err.message || 'Failed to remove discount');
    }
  };

  const lockedSelection = Boolean(appointment?.id);

  return (
    <Dialog open={open} onClose={saving ? undefined : onClose} fullWidth maxWidth="sm">
      <DialogTitle sx={{ pr: 6 }}>
        Set discount
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
          Select a client appointment, choose amount or percentage, and optionally add a reason.
        </Typography>
        <IconButton
          aria-label="Close"
          onClick={onClose}
          disabled={saving}
          sx={{ position: 'absolute', right: 8, top: 8 }}
        >
          <CloseIcon />
        </IconButton>
      </DialogTitle>

      <DialogContent dividers>
        <Stack spacing={2.25}>
          {error ? <Alert severity="error">{error}</Alert> : null}

          <FormControl fullWidth size="small" disabled={saving || lockedSelection}>
            <InputLabel id="discount-client-label">Client appointment</InputLabel>
            <Select
              labelId="discount-client-label"
              label="Client appointment"
              value={selectedAppointment?.id || ''}
              onChange={(event) => setSelectedId(event.target.value)}
            >
              {selectable.length === 0 ? (
                <MenuItem value="" disabled>
                  No appointments available
                </MenuItem>
              ) : (
                selectable.map((item) => (
                  <MenuItem key={item.id} value={item.id}>
                    {appointmentOptionLabel(item)}
                  </MenuItem>
                ))
              )}
            </Select>
          </FormControl>

          {selectedAppointment ? (
            <Box
              sx={{
                p: 1.5,
                borderRadius: 1.5,
                border: `1px solid ${palette.border}`,
                bgcolor: palette.backgroundAlt,
              }}
            >
              <Typography variant="caption" color="text.secondary" display="block">
                Original total
              </Typography>
              <Typography variant="h6" fontWeight={700}>
                {formatAppointmentAmount(originalTotal)}
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                {selectedAppointment.name || '—'}
                {selectedAppointment.email ? ` · ${selectedAppointment.email}` : ''}
              </Typography>
            </Box>
          ) : null}

          <FormControl component="fieldset" disabled={saving}>
            <Typography variant="subtitle2" fontWeight={700} gutterBottom>
              Discount type
            </Typography>
            <RadioGroup
              row
              value={discountType}
              onChange={(event) => setDiscountType(event.target.value)}
            >
              <FormControlLabel value="amount" control={<Radio size="small" />} label="Fixed amount (₱)" />
              <FormControlLabel value="percent" control={<Radio size="small" />} label="Percentage (%)" />
            </RadioGroup>
          </FormControl>

          <TextField
            size="small"
            type="number"
            label={discountType === 'percent' ? 'Discount percentage' : 'Discount amount'}
            value={discountValue}
            onChange={(event) => setDiscountValue(event.target.value)}
            disabled={saving || !selectedAppointment}
            fullWidth
            inputProps={{ min: 0, step: discountType === 'percent' ? 1 : 0.01 }}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  {discountType === 'percent' ? '%' : '₱'}
                </InputAdornment>
              ),
            }}
          />

          <TextField
            size="small"
            label="Reason / note (optional)"
            value={discountNote}
            onChange={(event) => setDiscountNote(event.target.value)}
            disabled={saving || !selectedAppointment}
            fullWidth
            multiline
            minRows={2}
            placeholder="e.g. Loyalty promo, staff courtesy adjustment"
          />

          {preview ? (
            <Box
              sx={{
                p: 1.5,
                borderRadius: 1.5,
                border: `1px solid ${palette.border}`,
              }}
            >
              <Stack spacing={0.75}>
                <Stack direction="row" justifyContent="space-between">
                  <Typography variant="body2" color="text.secondary">Discount</Typography>
                  <Typography variant="body2" fontWeight={600} color="error.main">
                    −{formatAppointmentAmount(preview.discountAmount)}
                  </Typography>
                </Stack>
                <Stack direction="row" justifyContent="space-between">
                  <Typography variant="body2" color="text.secondary">New total</Typography>
                  <Typography variant="body2" fontWeight={700}>
                    {formatAppointmentAmount(preview.totalAmount)}
                  </Typography>
                </Stack>
              </Stack>
            </Box>
          ) : null}
        </Stack>
      </DialogContent>

      <DialogActions sx={{ px: 3, py: 2, justifyContent: 'space-between' }}>
        <Box>
          {selectedAppointment && hasAppointmentDiscount(selectedAppointment) && onClear ? (
            <Button color="warning" onClick={handleClear} disabled={saving}>
              Remove discount
            </Button>
          ) : null}
        </Box>
        <Stack direction="row" spacing={1}>
          <Button onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button variant="contained" onClick={handleSave} disabled={saving || !selectedAppointment}>
            {saving ? 'Saving…' : 'Apply discount'}
          </Button>
        </Stack>
      </DialogActions>
    </Dialog>
  );
}

SetDiscountDialog.propTypes = {
  open: PropTypes.bool.isRequired,
  appointment: PropTypes.object,
  appointments: PropTypes.array,
  saving: PropTypes.bool,
  onClose: PropTypes.func.isRequired,
  onSave: PropTypes.func.isRequired,
  onClear: PropTypes.func,
};

export default SetDiscountDialog;
