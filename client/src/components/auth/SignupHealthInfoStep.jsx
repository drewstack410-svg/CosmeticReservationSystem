import { useRef, useState } from 'react';
import PropTypes from 'prop-types';
import {
  Box,
  Button,
  Chip,
  IconButton,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { AttachFile, Close } from '@mui/icons-material';
import { palette } from '../../theme/colors';
import { validateHealthAttachmentFile } from '../../services/healthAttachmentUpload';

function SignupHealthInfoStep({
  allergies,
  medications,
  medicalHistory,
  attachmentFiles,
  onAllergiesChange,
  onMedicationsChange,
  onMedicalHistoryChange,
  onAttachmentFilesChange,
}) {
  const inputRef = useRef(null);
  const [attachmentError, setAttachmentError] = useState('');

  const handleAddFiles = (fileList) => {
    const nextFiles = Array.from(fileList || []);
    if (!nextFiles.length) return;

    const validFiles = [];
    const errors = [];

    nextFiles.forEach((file) => {
      const validationError = validateHealthAttachmentFile(file);
      if (validationError) {
        errors.push(`${file.name}: ${validationError}`);
      } else {
        validFiles.push(file);
      }
    });

    if (errors.length) {
      setAttachmentError(errors[0]);
    } else {
      setAttachmentError('');
    }

    if (validFiles.length) {
      onAttachmentFilesChange([...attachmentFiles, ...validFiles]);
    }
  };

  const handleRemoveFile = (index) => {
    onAttachmentFilesChange(attachmentFiles.filter((_, itemIndex) => itemIndex !== index));
    setAttachmentError('');
  };

  return (
    <Box>
      <Typography variant="subtitle1" fontWeight={600} sx={{ mb: 0.5 }}>
        Health information
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        Share allergies, medications, and treatment history so our team can serve you safely.
        Attachments are optional.
      </Typography>

      <Stack spacing={2}>
        <TextField
          fullWidth
          label="Allergies"
          name="allergies"
          value={allergies}
          onChange={(event) => onAllergiesChange(event.target.value)}
          placeholder="e.g. Penicillin, latex"
        />

        <TextField
          fullWidth
          label="Medications"
          name="medications"
          value={medications}
          onChange={(event) => onMedicationsChange(event.target.value)}
          placeholder="e.g. Daily supplements, prescriptions"
        />

        <TextField
          fullWidth
          label="Medical / treatment history"
          name="medicalHistory"
          value={medicalHistory}
          onChange={(event) => onMedicalHistoryChange(event.target.value)}
          placeholder="Previous treatments, conditions, or notes"
          multiline
          minRows={3}
        />

        <Box>
          <Typography variant="body2" fontWeight={600} sx={{ mb: 1 }}>
            Attachments (optional)
          </Typography>
          <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1.5 }}>
            Upload lab results, prescriptions, or related documents (PNG, JPG, WebP, PDF up to 5 MB each).
          </Typography>

          <input
            ref={inputRef}
            type="file"
            hidden
            multiple
            accept="image/png,image/jpeg,image/webp,application/pdf"
            onChange={(event) => {
              handleAddFiles(event.target.files);
              event.target.value = '';
            }}
          />

          <Button
            type="button"
            variant="outlined"
            startIcon={<AttachFile />}
            onClick={() => inputRef.current?.click()}
          >
            Add attachment
          </Button>

          {attachmentError && (
            <Typography variant="caption" color="error" sx={{ display: 'block', mt: 1 }}>
              {attachmentError}
            </Typography>
          )}

          {attachmentFiles.length > 0 && (
            <Stack direction="row" flexWrap="wrap" gap={1} sx={{ mt: 1.5 }}>
              {attachmentFiles.map((file, index) => (
                <Chip
                  key={`${file.name}-${index}`}
                  label={file.name}
                  onDelete={() => handleRemoveFile(index)}
                  deleteIcon={(
                    <IconButton size="small">
                      <Close fontSize="small" />
                    </IconButton>
                  )}
                  sx={{
                    maxWidth: '100%',
                    bgcolor: palette.backgroundAlt,
                  }}
                />
              ))}
            </Stack>
          )}
        </Box>
      </Stack>
    </Box>
  );
}

SignupHealthInfoStep.propTypes = {
  allergies: PropTypes.string.isRequired,
  medications: PropTypes.string.isRequired,
  medicalHistory: PropTypes.string.isRequired,
  attachmentFiles: PropTypes.arrayOf(PropTypes.instanceOf(File)).isRequired,
  onAllergiesChange: PropTypes.func.isRequired,
  onMedicationsChange: PropTypes.func.isRequired,
  onMedicalHistoryChange: PropTypes.func.isRequired,
  onAttachmentFilesChange: PropTypes.func.isRequired,
};

export default SignupHealthInfoStep;
