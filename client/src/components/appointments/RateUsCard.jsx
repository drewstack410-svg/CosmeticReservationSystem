import { useState } from 'react';
import PropTypes from 'prop-types';
import {
  Alert,
  Box,
  Button,
  Rating,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { submitAppointmentReview } from '../../api/appointments';
import { palette } from '../../theme/colors';

function RateUsCard({ appointment, isCustomer, onSubmitted }) {
  const status = String(appointment?.status || '').toLowerCase();
  const existingRating = Number(appointment?.rating);
  const hasReview = Number.isInteger(existingRating) && existingRating >= 1;
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  if (status !== 'completed' && !hasReview) return null;

  if (hasReview) {
    return (
      <Box
        sx={{
          mt: 2,
          p: 2,
          borderRadius: 2,
          border: `1px solid ${palette.border}`,
          bgcolor: palette.paper,
        }}
      >
        <Typography variant="subtitle2" fontWeight={700}>
          Rate Us!
        </Typography>
        <Rating value={existingRating} readOnly sx={{ mt: 0.5 }} />
        {appointment.reviewComment ? (
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
            {appointment.reviewComment}
          </Typography>
        ) : null}
      </Box>
    );
  }

  if (!isCustomer) return null;

  const handleSubmit = async () => {
    if (!rating) {
      setError('Tap the stars to rate your visit.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const updated = await submitAppointmentReview(appointment.id, { rating, comment });
      onSubmitted?.(updated);
    } catch (err) {
      setError(err.message || 'Failed to send your feedback');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Box
      sx={{
        mt: 2,
        p: 2,
        borderRadius: 2,
        border: `1px solid ${palette.border}`,
        bgcolor: palette.paper,
      }}
    >
      <Typography variant="subtitle1" fontWeight={700}>
        Rate Us! ⭐⭐⭐⭐⭐
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5, mb: 1.5 }}>
        How was your procedure? Your feedback helps the clinic.
      </Typography>
      {error ? <Alert severity="error" sx={{ mb: 1.5 }}>{error}</Alert> : null}
      <Stack spacing={1.5}>
        <Rating
          name="visit-rating"
          value={rating}
          onChange={(_, value) => setRating(value || 0)}
          size="large"
        />
        <TextField
          label="Comments"
          placeholder="Tell us about your visit"
          value={comment}
          onChange={(event) => setComment(event.target.value)}
          multiline
          minRows={3}
          fullWidth
          inputProps={{ maxLength: 1000 }}
        />
        <Button
          variant="contained"
          disableElevation
          onClick={handleSubmit}
          disabled={saving || !rating}
          sx={{ alignSelf: 'flex-start' }}
        >
          {saving ? 'Sending…' : 'Submit feedback'}
        </Button>
      </Stack>
    </Box>
  );
}

RateUsCard.propTypes = {
  appointment: PropTypes.object.isRequired,
  isCustomer: PropTypes.bool,
  onSubmitted: PropTypes.func,
};

export default RateUsCard;
