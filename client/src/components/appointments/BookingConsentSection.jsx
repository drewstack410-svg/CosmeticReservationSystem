import PropTypes from 'prop-types';
import {
  Box,
  Checkbox,
  FormControlLabel,
  Stack,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from '@mui/material';
import { palette } from '../../theme/colors';
import {
  HEALTH_QUESTIONS,
  POLICY_TEXT,
  WAIVER_TEXT,
} from '../../utils/bookingConsent';

function BookingConsentSection({
  accepted,
  onAcceptedChange,
  showQuestionnaire,
  answers,
  onAnswerChange,
  disabled,
}) {
  return (
    <Stack spacing={1.5}>
      <Box>
        <Typography variant="subtitle2" fontWeight={700}>
          Waiver and clinic policy
        </Typography>
        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5, lineHeight: 1.45 }}>
          {`${WAIVER_TEXT} ${POLICY_TEXT}`}
        </Typography>
        <FormControlLabel
          sx={{ alignItems: 'flex-start', mt: 0.5, ml: 0 }}
          control={(
            <Checkbox
              size="small"
              checked={accepted}
              disabled={disabled}
              onChange={(event) => onAcceptedChange(event.target.checked)}
            />
          )}
          label={<Typography variant="body2">I have read and accept the waiver and clinic policy</Typography>}
        />
      </Box>

      {showQuestionnaire ? (
        <Box
          sx={{
            p: 1.5,
            borderRadius: 1.5,
            border: `1px solid ${palette.border}`,
            bgcolor: palette.paper,
          }}
        >
          <Typography variant="subtitle2" fontWeight={700}>
            Health questionnaire
          </Typography>
          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5, mb: 1.25 }}>
            New clients must answer every item before booking. Add details when the answer is yes.
          </Typography>
          <Stack spacing={1.25}>
            {HEALTH_QUESTIONS.map((question) => {
              const current = answers?.[question.id] || { answer: '', details: '' };
              return (
                <Box key={question.id}>
                  <Stack direction="row" spacing={1} alignItems="center" justifyContent="space-between">
                    <Typography variant="body2" fontWeight={600}>{question.label}</Typography>
                    <ToggleButtonGroup
                      exclusive
                      size="small"
                      disabled={disabled}
                      value={current.answer || null}
                      onChange={(_, value) => {
                        if (!value) return;
                        onAnswerChange(question.id, {
                          answer: value,
                          details: value === 'yes' ? current.details : '',
                        });
                      }}
                    >
                      <ToggleButton value="no" sx={{ px: 1.25, py: 0.25, textTransform: 'none' }}>
                        No
                      </ToggleButton>
                      <ToggleButton value="yes" sx={{ px: 1.25, py: 0.25, textTransform: 'none' }}>
                        Yes
                      </ToggleButton>
                    </ToggleButtonGroup>
                  </Stack>
                  {current.answer === 'yes' ? (
                    <TextField
                      fullWidth
                      size="small"
                      sx={{ mt: 0.75 }}
                      disabled={disabled}
                      label={`${question.label} details`}
                      value={current.details}
                      onChange={(event) => onAnswerChange(question.id, {
                        answer: 'yes',
                        details: event.target.value,
                      })}
                    />
                  ) : null}
                </Box>
              );
            })}
          </Stack>
        </Box>
      ) : null}
    </Stack>
  );
}

BookingConsentSection.propTypes = {
  accepted: PropTypes.bool,
  onAcceptedChange: PropTypes.func.isRequired,
  showQuestionnaire: PropTypes.bool,
  answers: PropTypes.object,
  onAnswerChange: PropTypes.func.isRequired,
  disabled: PropTypes.bool,
};

export default BookingConsentSection;
