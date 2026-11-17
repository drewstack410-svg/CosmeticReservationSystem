import { useCallback, useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import {
  Avatar,
  Box,
  Button,
  CircularProgress,
  IconButton,
  Stack,
  Typography,
} from '@mui/material';
import { PhotoCamera } from '@mui/icons-material';
import { palette } from '../../theme/colors';
import { validateLogoFile } from '../../services/logoUpload';

function UserPhotoUpload({
  value,
  previewFile,
  onChange,
  disabled = false,
  uploading: uploadingProp = false,
  size = 88,
  layout = 'centered',
  fallbackLetter = '?',
  optional = false,
}) {
  const inputRef = useRef(null);
  const [uploadingLocal, setUploadingLocal] = useState(false);
  const [error, setError] = useState('');
  const [localPreview, setLocalPreview] = useState('');
  const uploading = uploadingProp || uploadingLocal;

  useEffect(() => {
    if (!previewFile) {
      setLocalPreview('');
      return undefined;
    }

    const url = URL.createObjectURL(previewFile);
    setLocalPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [previewFile]);

  const previewUrl = localPreview || value || '';

  const handleFile = useCallback(
    async (file) => {
      if (!file || disabled || uploading) return;

      const validationError = validateLogoFile(file);
      if (validationError) {
        setError(validationError);
        return;
      }

      setError('');
      setUploadingLocal(true);
      try {
        await onChange({ photoFile: file, photoURL: value || '' });
      } finally {
        setUploadingLocal(false);
      }
    },
    [disabled, onChange, uploading, value],
  );

  const onInputChange = (event) => {
    const file = event.target.files?.[0];
    handleFile(file);
    event.target.value = '';
  };

  const avatarSx = {
    width: size,
    height: size,
    bgcolor: palette.backgroundAlt,
    color: 'primary.main',
    border: `2px solid ${palette.border}`,
    fontSize: size >= 80 ? '2rem' : '1.25rem',
    fontWeight: 700,
  };

  if (layout === 'compact') {
    return (
      <Box>
        <Box sx={{ position: 'relative', width: size, height: size }}>
          <Avatar src={previewUrl || undefined} sx={avatarSx}>
            {!previewUrl && fallbackLetter}
          </Avatar>
          {uploading && (
            <CircularProgress
              size={size}
              sx={{
                position: 'absolute',
                top: 0,
                left: 0,
                color: 'primary.main',
              }}
            />
          )}
          <IconButton
            size="small"
            aria-label={previewUrl ? 'Change profile photo' : 'Upload profile photo'}
            onClick={() => inputRef.current?.click()}
            disabled={disabled || uploading}
            sx={{
              position: 'absolute',
              right: -6,
              bottom: -6,
              bgcolor: 'background.paper',
              border: `1px solid ${palette.border}`,
              boxShadow: 1,
              '&:hover': { bgcolor: 'background.paper' },
            }}
          >
            <PhotoCamera sx={{ fontSize: 16 }} />
          </IconButton>
        </Box>
        <input
          ref={inputRef}
          type="file"
          accept="image/png,image/jpeg,image/jpg,image/webp"
          hidden
          required={false}
          onChange={onInputChange}
          disabled={disabled || uploading}
        />
        {error && (
          <Typography variant="caption" color="error" display="block" sx={{ mt: 0.75, maxWidth: size + 24 }}>
            {error}
          </Typography>
        )}
      </Box>
    );
  }

  return (
    <Stack alignItems="center" spacing={1}>
      <Box sx={{ position: 'relative' }}>
        <Avatar src={previewUrl || undefined} sx={avatarSx}>
          {!previewUrl && fallbackLetter}
        </Avatar>
        {uploading && (
          <CircularProgress
            size={size}
            sx={{
              position: 'absolute',
              top: 0,
              left: 0,
              color: 'primary.main',
            }}
          />
        )}
      </Box>
      <Button
        size="small"
        variant="outlined"
        startIcon={<PhotoCamera />}
        onClick={() => inputRef.current?.click()}
        disabled={disabled || uploading}
      >
        {previewUrl ? 'Change photo' : (optional ? 'Upload photo (optional)' : 'Upload photo')}
      </Button>
      <input
        ref={inputRef}
        type="file"
        accept="image/png,image/jpeg,image/jpg,image/webp"
        hidden
        required={false}
        onChange={onInputChange}
        disabled={disabled || uploading}
      />
      {error && (
        <Typography variant="caption" color="error">
          {error}
        </Typography>
      )}
    </Stack>
  );
}

UserPhotoUpload.propTypes = {
  value: PropTypes.string,
  previewFile: PropTypes.object,
  onChange: PropTypes.func.isRequired,
  disabled: PropTypes.bool,
  uploading: PropTypes.bool,
  size: PropTypes.number,
  layout: PropTypes.oneOf(['centered', 'compact']),
  fallbackLetter: PropTypes.string,
  optional: PropTypes.bool,
};

export default UserPhotoUpload;
