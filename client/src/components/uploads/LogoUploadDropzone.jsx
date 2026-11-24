import { useCallback, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import {
  Box,
  CircularProgress,
  Stack,
  Typography,
} from '@mui/material';
import { CloudUpload } from '@mui/icons-material';
import { palette } from '../../theme/colors';
import { HERO_PLACEHOLDER_LABEL } from '../../theme/hero';

function LogoUploadDropzone({
  value,
  onChange,
  onUpload,
  disabled = false,
  compact = false,
  banner = false,
  aspectRatio,
  fillContainer = false,
  placeholderLabel,
  narrowSlot = false,
}) {
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  const handleFile = useCallback(
    async (file) => {
      if (!file || disabled || uploading) return;
      setError('');
      setUploading(true);
      try {
        const url = await onUpload(file);
        onChange(url);
      } catch (err) {
        setError(err.message || 'Failed to upload logo');
      } finally {
        setUploading(false);
      }
    },
    [disabled, onChange, onUpload, uploading],
  );

  const onDragEnter = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!disabled && !uploading) setDragging(true);
  };

  const onDragLeave = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragging(false);
  };

  const onDragOver = (e) => {
    e.preventDefault();
    e.stopPropagation();
  };

  const onDrop = (e) => {
    e.preventDefault();
    e.stopPropagation();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    handleFile(file);
  };

  const onInputChange = (e) => {
    const file = e.target.files?.[0];
    handleFile(file);
    e.target.value = '';
  };

  if (banner) {
    const bannerMinHeight = compact ? 88 : 120;
    const sizeSx = fillContainer
      ? { width: '100%', height: '100%', minHeight: 0 }
      : aspectRatio
        ? { width: '100%', aspectRatio, minHeight: 0 }
        : { minHeight: bannerMinHeight };
    return (
      <Box sx={fillContainer ? { height: '100%', containerType: 'size' } : undefined}>
        <Box
          role="button"
          tabIndex={disabled || uploading ? -1 : 0}
          onClick={() => !disabled && !uploading && inputRef.current?.click()}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              if (!disabled && !uploading) inputRef.current?.click();
            }
          }}
          onDragEnter={onDragEnter}
          onDragLeave={onDragLeave}
          onDragOver={onDragOver}
          onDrop={onDrop}
          sx={{
            border: `2px dashed ${dragging ? palette.primary : palette.border}`,
            borderRadius: 1.5,
            overflow: 'hidden',
            ...sizeSx,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: disabled || uploading ? 'not-allowed' : 'pointer',
            bgcolor: dragging ? palette.navHover : palette.paper,
            opacity: disabled ? 0.6 : 1,
            position: 'relative',
            '&:hover': {
              borderColor: disabled || uploading ? palette.border : palette.primary,
            },
          }}
        >
          <input
            ref={inputRef}
            type="file"
            accept="image/png,image/jpeg,image/jpg,image/webp"
            hidden
            onChange={onInputChange}
            disabled={disabled || uploading}
          />
          {uploading ? (
            <CircularProgress size={compact ? 22 : 32} />
          ) : value ? (
            <Box
              component="img"
              src={value}
              alt="Slide background"
              sx={{
                position: 'absolute',
                inset: 0,
                width: '100%',
                height: '100%',
                objectFit: 'cover',
              }}
            />
          ) : (
            <Stack
              alignItems="center"
              spacing={compact ? 0.25 : 0.5}
              sx={{
                py: compact ? 0.5 : 2,
                px: narrowSlot ? 0.25 : 1,
                width: '100%',
                maxWidth: '100%',
              }}
            >
              <Typography
                variant={compact ? 'caption' : 'body1'}
                fontWeight={600}
                color="text.secondary"
                sx={{
                  fontSize: narrowSlot
                    ? 'clamp(0.35rem, 18cqw, 0.55rem)'
                    : fillContainer
                      ? 'clamp(0.45rem, 8cqw, 0.7rem)'
                      : compact
                        ? '0.7rem'
                        : undefined,
                  lineHeight: 1.15,
                  textAlign: 'center',
                  wordBreak: 'break-word',
                  overflow: 'hidden',
                  display: '-webkit-box',
                  WebkitLineClamp: narrowSlot ? 4 : 2,
                  WebkitBoxOrient: 'vertical',
                  width: '100%',
                }}
              >
                {placeholderLabel ?? HERO_PLACEHOLDER_LABEL}
              </Typography>
              {!compact && (
                <>
                  <CloudUpload sx={{ fontSize: 28, color: palette.textMuted }} />
                  <Typography variant="caption" color="text.secondary">
                    Click or drag to upload · PNG, JPG, WebP · max 2 MB
                  </Typography>
                </>
              )}
            </Stack>
          )}
        </Box>
        {error && (
          <Typography variant="caption" color="error" sx={{ display: 'block', mt: 1 }}>
            {error}
          </Typography>
        )}
      </Box>
    );
  }

  if (compact) {
    return (
      <Box>
        <Box
          role="button"
          tabIndex={disabled || uploading ? -1 : 0}
          onClick={() => !disabled && !uploading && inputRef.current?.click()}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              if (!disabled && !uploading) inputRef.current?.click();
            }
          }}
          onDragEnter={onDragEnter}
          onDragLeave={onDragLeave}
          onDragOver={onDragOver}
          onDrop={onDrop}
          sx={{
            width: 96,
            height: 96,
            border: `2px dashed ${dragging ? palette.primary : palette.border}`,
            borderRadius: 2,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            cursor: disabled || uploading ? 'not-allowed' : 'pointer',
            bgcolor: dragging ? palette.navHover : palette.paper,
            flexShrink: 0,
            overflow: 'hidden',
            '&:hover': {
              borderColor: disabled || uploading ? palette.border : palette.primary,
            },
          }}
        >
          <input
            ref={inputRef}
            type="file"
            accept="image/png,image/jpeg,image/jpg,image/webp,image/svg+xml"
            hidden
            onChange={onInputChange}
            disabled={disabled || uploading}
          />
          {uploading ? (
            <CircularProgress size={24} />
          ) : value ? (
            <Box
              component="img"
              src={value}
              alt="Logo"
              sx={{ width: '100%', height: '100%', objectFit: 'contain' }}
            />
          ) : (
            <CloudUpload sx={{ fontSize: 28, color: palette.textMuted }} />
          )}
        </Box>
        {error && (
          <Typography variant="caption" color="error" sx={{ display: 'block', mt: 0.5, maxWidth: 96 }}>
            {error}
          </Typography>
        )}
      </Box>
    );
  }

  return (
    <Box>
      <Box
        role="button"
        tabIndex={disabled || uploading ? -1 : 0}
        onClick={() => !disabled && !uploading && inputRef.current?.click()}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            if (!disabled && !uploading) inputRef.current?.click();
          }
        }}
        onDragEnter={onDragEnter}
        onDragLeave={onDragLeave}
        onDragOver={onDragOver}
        onDrop={onDrop}
        sx={{
          border: `2px dashed ${dragging ? palette.primary : palette.border}`,
          borderRadius: 2,
          p: 2,
          textAlign: 'center',
          cursor: disabled || uploading ? 'not-allowed' : 'pointer',
          bgcolor: dragging ? palette.navHover : palette.paper,
          opacity: disabled ? 0.6 : 1,
          transition: 'border-color 0.2s ease, background-color 0.2s ease',
          '&:hover': {
            borderColor: disabled || uploading ? palette.border : palette.primary,
            bgcolor: disabled || uploading ? palette.paper : palette.navHover,
          },
        }}
      >
        <input
          ref={inputRef}
          type="file"
          accept="image/png,image/jpeg,image/jpg,image/webp,image/svg+xml"
          hidden
          onChange={onInputChange}
          disabled={disabled || uploading}
        />

        {uploading ? (
          <CircularProgress size={32} sx={{ my: 1 }} />
        ) : value ? (
          <Box
            component="img"
            src={value}
            alt="Logo preview"
            sx={{
              maxHeight: 112,
              maxWidth: '100%',
              objectFit: 'contain',
              display: 'block',
              mx: 'auto',
              mb: 1,
            }}
          />
        ) : (
          <CloudUpload sx={{ fontSize: 36, color: palette.textMuted, mb: 1 }} />
        )}

        <Typography variant="body2" fontWeight={600}>
          {uploading ? 'Uploading…' : 'Drag & drop your logo'}
        </Typography>
        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 0.5 }}>
          or click to browse · PNG, JPG, WebP, SVG · max 2 MB
        </Typography>
      </Box>

      {error && (
        <Typography variant="caption" color="error" sx={{ display: 'block', mt: 1 }}>
          {error}
        </Typography>
      )}
    </Box>
  );
}

LogoUploadDropzone.propTypes = {
  value: PropTypes.string,
  onChange: PropTypes.func.isRequired,
  onUpload: PropTypes.func.isRequired,
  disabled: PropTypes.bool,
  compact: PropTypes.bool,
  banner: PropTypes.bool,
  aspectRatio: PropTypes.string,
  fillContainer: PropTypes.bool,
  placeholderLabel: PropTypes.string,
  narrowSlot: PropTypes.bool,
};

export default LogoUploadDropzone;
