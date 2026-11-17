import PropTypes from 'prop-types';
import {
  Box,
  Button,
  IconButton,
  Paper,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { Add, DeleteOutline } from '@mui/icons-material';
import { createEmptyTerm } from '../../theme/settings';
import { LEGAL_SECTION_MAX_COUNT } from '../../utils/validation';
import { palette } from '../../theme/colors';

function TermsEditor({
  terms,
  onChange,
  disabled = false,
  emptyMessage = '',
  sectionErrors = {},
}) {
  const updateTerm = (index, patch) => {
    onChange(terms.map((item, i) => (i === index ? { ...item, ...patch } : item)));
  };

  const addTerm = () => {
    onChange([...terms, createEmptyTerm()]);
  };

  const removeTerm = (index) => {
    onChange(terms.filter((_, i) => i !== index));
  };

  return (
    <Stack spacing={2}>
      {terms.length === 0 && (
        <Typography variant="body2" color="text.secondary">
          {emptyMessage || 'No terms yet. Add a section with a title and details — sign-up users accept these on the first step.'}
        </Typography>
      )}

      {terms.map((term, index) => {
        const errors = sectionErrors[index] || {};

        return (
          <Paper
            key={term.id}
            variant="outlined"
            sx={{
              p: 2,
              borderColor: errors.title || errors.details ? 'error.main' : palette.border,
              bgcolor: palette.backgroundAlt,
            }}
          >
            <Stack spacing={1.5}>
              <Stack direction="row" alignItems="center" justifyContent="space-between" spacing={1}>
                <Typography variant="subtitle2" fontWeight={700}>
                  {term.title?.trim() || `Section ${index + 1}`}
                </Typography>
                <IconButton
                  size="small"
                  aria-label="Delete term"
                  onClick={() => removeTerm(index)}
                  disabled={disabled}
                  color="error"
                >
                  <DeleteOutline fontSize="small" />
                </IconButton>
              </Stack>
              <TextField
                label="Title"
                value={term.title}
                onChange={(event) => updateTerm(index, { title: event.target.value })}
                disabled={disabled}
                fullWidth
                size="small"
                error={Boolean(errors.title)}
                helperText={errors.title || ''}
                inputProps={{ maxLength: 200 }}
              />
              <TextField
                label="Details"
                value={term.details}
                onChange={(event) => updateTerm(index, { details: event.target.value })}
                disabled={disabled}
                fullWidth
                multiline
                minRows={5}
                size="small"
                error={Boolean(errors.details)}
                helperText={errors.details || ''}
                inputProps={{ maxLength: 10000 }}
              />
            </Stack>
          </Paper>
        );
      })}

      <Box>
        <Button
          variant="outlined"
          size="small"
          startIcon={<Add />}
          onClick={addTerm}
          disabled={disabled || terms.length >= LEGAL_SECTION_MAX_COUNT}
        >
          Add section
        </Button>
      </Box>
    </Stack>
  );
}

TermsEditor.propTypes = {
  terms: PropTypes.arrayOf(PropTypes.shape({
    id: PropTypes.string.isRequired,
    title: PropTypes.string,
    details: PropTypes.string,
  })).isRequired,
  onChange: PropTypes.func.isRequired,
  disabled: PropTypes.bool,
  emptyMessage: PropTypes.string,
  sectionErrors: PropTypes.objectOf(PropTypes.shape({
    title: PropTypes.string,
    details: PropTypes.string,
  })),
};

export default TermsEditor;
