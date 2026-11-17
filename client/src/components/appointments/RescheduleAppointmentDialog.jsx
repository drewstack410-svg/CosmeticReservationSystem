import { useEffect, useMemo, useState } from 'react';
import PropTypes from 'prop-types';
import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  MenuItem,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import { format, isValid, parse, startOfDay } from 'date-fns';
import { fetchBookedSlots } from '../../api/appointments';
import { fetchDoctors } from '../../api/users';
import {
  BOOKING_TIME_SLOTS,
  getAvailableSlotsForDate,
  isDateBookable,
} from '../../utils/doctorAvailability';

function parseAppointmentDate(value) {
  const raw = String(value || '').trim();
  if (!raw) return null;
  const parsed = parse(raw, 'M/d/yyyy', new Date());
  return isValid(parsed) ? parsed : null;
}

function toInputDateValue(date) {
  if (!date || !isValid(date)) return '';
  return format(date, 'yyyy-MM-dd');
}

function fromInputDateValue(value) {
  const raw = String(value || '').trim();
  if (!raw) return null;
  const parsed = parse(raw, 'yyyy-MM-dd', new Date());
  return isValid(parsed) ? parsed : null;
}

function RescheduleAppointmentDialog({
  open,
  appointment,
  saving = false,
  onClose,
  onSave,
}) {
  const [selectedDate, setSelectedDate] = useState(null);
  const [timeSlot, setTimeSlot] = useState('');
  const [bookedSlots, setBookedSlots] = useState([]);
  const [specialist, setSpecialist] = useState(null);
  const [loadingSpecialist, setLoadingSpecialist] = useState(false);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open || !appointment) return;
    setSelectedDate(parseAppointmentDate(appointment.date));
    setTimeSlot(String(appointment.timeSlot || '').trim());
    setError('');
  }, [open, appointment]);

  useEffect(() => {
    if (!open || !appointment?.doctor) {
      setSpecialist(null);
      return undefined;
    }

    let cancelled = false;
    setLoadingSpecialist(true);
    fetchDoctors()
      .then((doctors) => {
        if (cancelled) return;
        const target = String(appointment.doctor || '').trim().toLowerCase();
        const match = (Array.isArray(doctors) ? doctors : []).find(
          (item) => String(item?.name || '').trim().toLowerCase() === target,
        );
        setSpecialist(match || null);
      })
      .catch(() => {
        if (!cancelled) setSpecialist(null);
      })
      .finally(() => {
        if (!cancelled) setLoadingSpecialist(false);
      });

    return () => {
      cancelled = true;
    };
  }, [open, appointment?.doctor]);

  const dateKey = selectedDate && isValid(selectedDate)
    ? format(selectedDate, 'M/d/yyyy')
    : '';

  const dateBookable = useMemo(() => {
    if (!selectedDate || !isValid(selectedDate)) return false;
    if (!specialist) return true;
    return isDateBookable(specialist.availability, selectedDate);
  }, [selectedDate, specialist]);

  const openSlotsFromAvailability = useMemo(() => {
    if (!selectedDate || !isValid(selectedDate) || !dateBookable) return [];
    if (!specialist) return [...BOOKING_TIME_SLOTS];
    return getAvailableSlotsForDate(specialist.availability, selectedDate);
  }, [selectedDate, specialist, dateBookable]);

  useEffect(() => {
    if (!open || !dateKey || !appointment?.doctor || !dateBookable) {
      setBookedSlots([]);
      return undefined;
    }

    let cancelled = false;
    setLoadingSlots(true);
    fetchBookedSlots({ doctor: appointment.doctor, date: dateKey })
      .then((slots) => {
        if (!cancelled) setBookedSlots(Array.isArray(slots) ? slots : []);
      })
      .catch(() => {
        if (!cancelled) setBookedSlots([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingSlots(false);
      });

    return () => {
      cancelled = true;
    };
  }, [open, dateKey, appointment?.doctor, dateBookable]);

  const currentSlot = String(appointment?.timeSlot || '').trim();
  const currentDate = String(appointment?.date || '').trim();

  const slotOptions = useMemo(() => {
    const taken = new Set(
      bookedSlots
        .map((slot) => String(slot || '').trim())
        .filter(Boolean),
    );
    const openSet = new Set(openSlotsFromAvailability);

    return BOOKING_TIME_SLOTS.map((slot) => {
      const isCurrent = dateKey === currentDate && slot === currentSlot;
      const specialistClosed = dateBookable && !openSet.has(slot) && !isCurrent;
      const alreadyBooked = taken.has(slot) && !isCurrent;
      let reason = '';
      if (!dateBookable) reason = 'Day unavailable';
      else if (specialistClosed) reason = 'Specialist unavailable';
      else if (alreadyBooked) reason = 'Already booked';
      return {
        slot,
        available: !reason,
        reason,
      };
    });
  }, [
    bookedSlots,
    openSlotsFromAvailability,
    dateKey,
    currentDate,
    currentSlot,
    dateBookable,
  ]);

  useEffect(() => {
    if (!timeSlot) return;
    const match = slotOptions.find((item) => item.slot === timeSlot);
    if (match && !match.available) {
      setTimeSlot('');
    }
  }, [slotOptions, timeSlot]);

  const handleSave = async () => {
    setError('');
    if (!dateKey || !timeSlot) {
      setError('Choose an available date and time slot.');
      return;
    }
    if (!dateBookable) {
      setError('That day is unavailable for this specialist. Pick another date.');
      return;
    }
    const selected = slotOptions.find((item) => item.slot === timeSlot);
    if (!selected?.available) {
      setError('That time slot is unavailable. Pick another time.');
      return;
    }
    try {
      await onSave({ date: dateKey, timeSlot, status: 'reschedule' });
    } catch (err) {
      setError(err.message || 'Failed to reschedule appointment');
    }
  };

  const minDate = format(startOfDay(new Date()), 'yyyy-MM-dd');
  const availableCount = slotOptions.filter((item) => item.available).length;

  return (
    <Dialog open={open} onClose={saving ? undefined : onClose} fullWidth maxWidth="xs">
      <DialogTitle sx={{ pr: 6 }}>
        Reschedule booking
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
          {appointment?.name || 'Client'}
          {' · '}
          {appointment?.service || 'Appointment'}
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
        <Stack spacing={2}>
          {error ? <Alert severity="error">{error}</Alert> : null}
          <Alert severity="info">
            Unavailable days and times for this specialist are blocked. Status will be set to Reschedule.
          </Alert>
          <TextField
            label="New date"
            type="date"
            size="small"
            fullWidth
            value={toInputDateValue(selectedDate)}
            onChange={(event) => setSelectedDate(fromInputDateValue(event.target.value))}
            disabled={saving || loadingSpecialist}
            InputLabelProps={{ shrink: true }}
            inputProps={{ min: minDate }}
            helperText={
              loadingSpecialist
                ? 'Loading specialist availability…'
                : selectedDate && !dateBookable
                  ? 'This day is closed or blocked for the specialist.'
                  : ' '
            }
            error={Boolean(selectedDate && !dateBookable)}
          />
          <TextField
            select
            size="small"
            label="New time slot"
            value={timeSlot}
            onChange={(event) => setTimeSlot(event.target.value)}
            disabled={saving || loadingSlots || !dateKey || !dateBookable}
            helperText={
              loadingSlots
                ? 'Checking booked slots…'
                : dateBookable
                  ? `${availableCount} available slot${availableCount === 1 ? '' : 's'}`
                  : 'Pick an available day first'
            }
          >
            {slotOptions.map((item) => (
              <MenuItem key={item.slot} value={item.slot} disabled={!item.available}>
                {item.available
                  ? item.slot
                  : `${item.slot} · ${item.reason}`}
              </MenuItem>
            ))}
          </TextField>
          {dateBookable && availableCount === 0 ? (
            <Alert severity="warning">
              No open times on this day. Choose another date.
            </Alert>
          ) : null}
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, py: 2 }}>
        <Button onClick={onClose} disabled={saving}>Close</Button>
        <Button
          variant="contained"
          onClick={handleSave}
          disabled={saving || !dateKey || !timeSlot || !dateBookable}
        >
          {saving ? 'Saving…' : 'Save new schedule'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

RescheduleAppointmentDialog.propTypes = {
  open: PropTypes.bool.isRequired,
  appointment: PropTypes.object,
  saving: PropTypes.bool,
  onClose: PropTypes.func.isRequired,
  onSave: PropTypes.func.isRequired,
};

export default RescheduleAppointmentDialog;
