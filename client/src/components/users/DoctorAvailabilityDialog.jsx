import { useEffect, useMemo, useState } from 'react';
import PropTypes from 'prop-types';
import {
  Alert,
  Box,
  Button,
  Checkbox,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  FormControlLabel,
  FormGroup,
  IconButton,
  InputLabel,
  MenuItem,
  Radio,
  Select,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import {
  BOOKING_TIME_SLOTS,
  WEEKDAY_LABELS,
  formatPosDateKey,
  normalizeAvailability,
} from '../../utils/doctorAvailability';
import { formatUserName } from '../../api/users';
import { palette } from '../../theme/colors';

const SECTION_OPTIONS = [
  { value: 'weekly', label: 'Weekly schedule' },
  { value: 'blocked', label: 'Blocked dates' },
  { value: 'slots', label: 'Disable specific time slots' },
];

function summarizeAvailability(avail) {
  const offDays = WEEKDAY_LABELS
    .filter((_, day) => !avail.weekdays[day])
    .map((label) => label.slice(0, 3));
  const blockedCount = avail.blockedDates.length;
  const slotDates = Object.keys(avail.blockedSlotsByDate || {});
  return { offDays, blockedCount, slotDates };
}

function DoctorAvailabilityDialog({
  open,
  user,
  saving = false,
  onClose,
  onSave,
}) {
  const [draft, setDraft] = useState(() => normalizeAvailability(null));
  const [section, setSection] = useState('weekly');
  const [blockDateInput, setBlockDateInput] = useState('');
  const [slotDateInput, setSlotDateInput] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!open) return;
    const next = normalizeAvailability(user?.availability);
    setDraft(next);
    setSection('weekly');
    setBlockDateInput('');
    // Prefer first date that already has blocked slots so the last edit is visible.
    const existingSlotDates = Object.keys(next.blockedSlotsByDate || {});
    if (existingSlotDates.length) {
      const [month, day, year] = existingSlotDates[0].split('/');
      const iso = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      setSlotDateInput(iso);
    } else {
      setSlotDateInput('');
    }
    setError('');
  }, [open, user]);

  const doctorName = formatUserName(user) || 'Specialist';
  const summary = useMemo(() => summarizeAvailability(draft), [draft]);
  const hasExisting = Boolean(
    user?.availability
    && (
      (user.availability.blockedDates || []).length
      || Object.keys(user.availability.blockedSlotsByDate || {}).length
      || user.availability.weekdays
    ),
  );

  const slotDateKey = useMemo(
    () => (slotDateInput ? formatPosDateKey(new Date(`${slotDateInput}T00:00:00`)) : ''),
    [slotDateInput],
  );
  const slotsForSelectedDate = draft.blockedSlotsByDate[slotDateKey] || [];

  /** Check = day off / not available. Stored weekdays[day] remains true when available. */
  const handleToggleUnavailableWeekday = (day) => {
    setDraft((prev) => ({
      ...prev,
      weekdays: {
        ...prev.weekdays,
        [day]: !prev.weekdays[day],
      },
    }));
  };

  const handleAddBlockedDate = () => {
    if (!blockDateInput) return;
    const key = formatPosDateKey(new Date(`${blockDateInput}T00:00:00`));
    if (!key) return;
    setDraft((prev) => ({
      ...prev,
      blockedDates: prev.blockedDates.includes(key)
        ? prev.blockedDates
        : [...prev.blockedDates, key].sort((a, b) => new Date(a) - new Date(b)),
    }));
    setBlockDateInput('');
  };

  const handleRemoveBlockedDate = (key) => {
    setDraft((prev) => ({
      ...prev,
      blockedDates: prev.blockedDates.filter((item) => item !== key),
    }));
  };

  const handleToggleSlot = (slot) => {
    if (!slotDateKey) return;
    setDraft((prev) => {
      const current = prev.blockedSlotsByDate[slotDateKey] || [];
      const nextSlots = current.includes(slot)
        ? current.filter((item) => item !== slot)
        : [...current, slot];
      const nextMap = { ...prev.blockedSlotsByDate };
      if (nextSlots.length === 0) {
        delete nextMap[slotDateKey];
      } else {
        nextMap[slotDateKey] = nextSlots;
      }
      return { ...prev, blockedSlotsByDate: nextMap };
    });
  };

  const handleSave = async () => {
    setError('');
    try {
      await onSave(normalizeAvailability(draft));
    } catch (err) {
      setError(err.message || 'Failed to save availability');
    }
  };

  return (
    <Dialog open={open} onClose={saving ? undefined : onClose} fullWidth maxWidth="sm">
      <DialogTitle sx={{ pr: 6 }}>
        {hasExisting ? 'Edit availability' : 'Set availability'}
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
          {doctorName} — last saved schedule is loaded below. Change any section, then save to update the calendar.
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
        <Stack spacing={2.5}>
          {error ? <Alert severity="error">{error}</Alert> : null}

          <Alert severity="info" sx={{ py: 1 }}>
            <Typography variant="body2" fontWeight={700} sx={{ mb: 0.5 }}>
              Current schedule
            </Typography>
            <Typography variant="caption" display="block">
              Days off:{' '}
              {summary.offDays.length ? summary.offDays.join(', ') : 'None (available every weekday)'}
            </Typography>
            <Typography variant="caption" display="block">
              Blocked dates: {summary.blockedCount || 0}
            </Typography>
            <Typography variant="caption" display="block">
              Dates with blocked slots:{' '}
              {summary.slotDates.length ? summary.slotDates.join(', ') : 'None'}
            </Typography>
          </Alert>

          <FormControl fullWidth size="small">
            <InputLabel id="availability-section-label" shrink>
              Edit section
            </InputLabel>
            <Select
              labelId="availability-section-label"
              label="Edit section"
              value={section}
              onChange={(event) => setSection(event.target.value)}
              disabled={saving}
              notched
            >
              {SECTION_OPTIONS.map((option) => (
                <MenuItem key={option.value} value={option.value}>
                  {option.label}
                </MenuItem>
              ))}
            </Select>
          </FormControl>

          {section === 'weekly' ? (
            <Box>
              <Typography variant="subtitle2" fontWeight={700} gutterBottom>
                Weekly schedule
              </Typography>
              <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 1 }}>
                Check days that are not available. Uncheck a day to make it bookable again.
              </Typography>
              <FormGroup row sx={{ gap: 0.5 }}>
                {WEEKDAY_LABELS.map((label, day) => (
                  <FormControlLabel
                    key={label}
                    control={(
                      <Checkbox
                        size="small"
                        checked={!Boolean(draft.weekdays[day])}
                        onChange={() => handleToggleUnavailableWeekday(day)}
                        disabled={saving}
                      />
                    )}
                    label={label.slice(0, 3)}
                  />
                ))}
              </FormGroup>
            </Box>
          ) : null}

          {section === 'blocked' ? (
            <Box>
              <Typography variant="subtitle2" fontWeight={700} gutterBottom>
                Blocked dates
              </Typography>
              <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 1 }}>
                Full days off. Remove a date below to make that day available again.
              </Typography>
              <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1} sx={{ mb: 1.25 }}>
                <TextField
                  type="date"
                  size="small"
                  label="Date"
                  value={blockDateInput}
                  onChange={(event) => setBlockDateInput(event.target.value)}
                  InputLabelProps={{ shrink: true }}
                  disabled={saving}
                  fullWidth
                />
                <Button
                  variant="outlined"
                  onClick={handleAddBlockedDate}
                  disabled={saving || !blockDateInput}
                  sx={{ whiteSpace: 'nowrap' }}
                >
                  Add date
                </Button>
              </Stack>
              <Stack direction="row" flexWrap="wrap" gap={0.75}>
                {draft.blockedDates.length === 0 ? (
                  <Typography variant="body2" color="text.secondary">
                    No blocked dates.
                  </Typography>
                ) : (
                  draft.blockedDates.map((key) => (
                    <Chip
                      key={key}
                      label={key}
                      onDelete={saving ? undefined : () => handleRemoveBlockedDate(key)}
                      deleteIcon={<DeleteOutlineIcon />}
                      size="small"
                      sx={{ borderColor: palette.border }}
                      variant="outlined"
                    />
                  ))
                )}
              </Stack>
            </Box>
          ) : null}

          {section === 'slots' ? (
            <Box>
              <Typography variant="subtitle2" fontWeight={700} gutterBottom>
                Disable specific time slots
              </Typography>
              <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 1 }}>
                Pick a date, then select the slots that are not available. Select a slot again to open it.
              </Typography>
              {summary.slotDates.length ? (
                <Stack direction="row" flexWrap="wrap" gap={0.75} sx={{ mb: 1.25 }}>
                  {summary.slotDates.map((key) => {
                    const [month, day, year] = key.split('/');
                    const iso = `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
                    return (
                      <Chip
                        key={key}
                        label={key}
                        size="small"
                        color={slotDateInput === iso ? 'primary' : 'default'}
                        variant={slotDateInput === iso ? 'filled' : 'outlined'}
                        onClick={() => setSlotDateInput(iso)}
                        disabled={saving}
                      />
                    );
                  })}
                </Stack>
              ) : null}
              <TextField
                type="date"
                size="small"
                label="Date"
                value={slotDateInput}
                onChange={(event) => setSlotDateInput(event.target.value)}
                InputLabelProps={{ shrink: true }}
                disabled={saving}
                fullWidth
                sx={{ mb: 1.25 }}
              />
              {slotDateKey ? (
                <FormGroup>
                  {BOOKING_TIME_SLOTS.map((slot) => {
                    const blocked = slotsForSelectedDate.includes(slot);
                    return (
                      <FormControlLabel
                        key={slot}
                        sx={{ ml: 0, mr: 0, py: 0.25 }}
                        onClick={(event) => {
                          event.preventDefault();
                          if (!saving) handleToggleSlot(slot);
                        }}
                        control={(
                          <Radio
                            size="small"
                            checked={blocked}
                            disabled={saving}
                            inputProps={{ 'aria-label': slot }}
                          />
                        )}
                        label={slot}
                      />
                    );
                  })}
                </FormGroup>
              ) : (
                <Typography variant="body2" color="text.secondary">
                  Select a date to manage slots.
                </Typography>
              )}
            </Box>
          ) : null}
        </Stack>
      </DialogContent>

      <DialogActions sx={{ px: 3, py: 2 }}>
        <Button onClick={onClose} disabled={saving}>
          Cancel
        </Button>
        <Button variant="contained" onClick={handleSave} disabled={saving}>
          {saving ? 'Saving…' : 'Update calendar'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

DoctorAvailabilityDialog.propTypes = {
  open: PropTypes.bool.isRequired,
  user: PropTypes.object,
  saving: PropTypes.bool,
  onClose: PropTypes.func.isRequired,
  onSave: PropTypes.func.isRequired,
};

export default DoctorAvailabilityDialog;
