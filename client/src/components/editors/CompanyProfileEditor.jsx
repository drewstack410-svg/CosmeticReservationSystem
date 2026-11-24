import { useCallback, useMemo } from 'react';
import {
  Box,
  Divider,
  FormControlLabel,
  Paper,
  Stack,
  Switch,
  TextField,
  Typography,
} from '@mui/material';
import { useAuth } from '../../contexts/AuthContext';
import { uploadCompanyLogo } from '../../services/logoUpload';
import LogoUploadDropzone from '../uploads/LogoUploadDropzone';
import RichTextEditor from './RichTextEditor';
import { companyFieldGroups } from '../../theme/company';
import { useLandingTheme } from '../../hooks/useLandingTheme';
import PropTypes from 'prop-types';

function CompanyProfileEditor({
  draft,
  onChange,
  disabled = false,
  groups,
  showLogo = true,
  showGroupTitles = true,
  fieldErrors = {},
}) {
  const { currentUser } = useAuth();
  const { colors, themePagePanel, authSectionTitle } = useLandingTheme();

  const visibleGroups = useMemo(() => {
    if (!groups?.length) return companyFieldGroups;
    return companyFieldGroups.filter((group) => groups.includes(group.title));
  }, [groups]);

  const handleLogoUpload = useCallback(
    (file) => uploadCompanyLogo(file, currentUser?.uid || 'default'),
    [currentUser?.uid],
  );

  const handleLogoChange = (url) => {
    onChange('logoSrc', url);
  };

  return (
    <Box>
      {showLogo && (
        <Paper
          variant="outlined"
          elevation={0}
          sx={{
            ...themePagePanel,
            mb: visibleGroups.length > 0 ? 2 : 0,
          }}
        >
          <Stack direction="row" spacing={2} alignItems="flex-start">
            <LogoUploadDropzone
              compact
              value={draft.logoSrc}
              onChange={handleLogoChange}
              onUpload={handleLogoUpload}
              disabled={disabled}
            />
            <Stack spacing={1.5} sx={{ flex: 1, minWidth: 0 }}>
              <TextField
                fullWidth
                size="small"
                label="Company name"
              value={draft.companyName ?? ''}
              onChange={(e) => onChange('companyName', e.target.value)}
              disabled={disabled}
              error={Boolean(fieldErrors.companyName)}
              helperText={fieldErrors.companyName || undefined}
            />
            <TextField
              fullWidth
              size="small"
              label="Tagline"
              value={draft.tagline ?? ''}
              onChange={(e) => onChange('tagline', e.target.value)}
              disabled={disabled}
              error={Boolean(fieldErrors.tagline)}
              helperText={fieldErrors.tagline || undefined}
            />
            <TextField
              fullWidth
              size="small"
              label="Logo alt text"
              value={draft.logoAlt ?? ''}
              onChange={(e) => onChange('logoAlt', e.target.value)}
              disabled={disabled}
              error={Boolean(fieldErrors.logoAlt)}
              helperText={fieldErrors.logoAlt || undefined}
            />
              <FormControlLabel
                control={
                  <Switch
                    size="small"
                    checked={Boolean(draft.showWordmark)}
                    onChange={(e) => onChange('showWordmark', e.target.checked)}
                    disabled={disabled}
                  />
                }
                label={
                  <Typography variant="body2">Show company name beside logo</Typography>
                }
                sx={{ ml: 0 }}
              />
            </Stack>
          </Stack>
        </Paper>
      )}

      {visibleGroups.map((group, index) => (
        <Box key={group.title}>
          {index > 0 && <Divider sx={{ my: 2, borderColor: colors.divider }} />}
          {showGroupTitles && (
            <Typography component="h3" sx={{ ...authSectionTitle, mb: 1.5 }}>
              {group.title}
            </Typography>
          )}
          <Stack spacing={1.5}>
            {group.fields.map((field) => {
              const fieldError = fieldErrors[field.key];
              const helperText = fieldError || field.helperText;
              const fieldValue = field.key.includes('.')
                ? field.key.split('.').reduce((acc, part) => acc?.[part], draft)
                : draft[field.key];

              return field.richText ? (
                <RichTextEditor
                  key={field.key}
                  label={field.label}
                  value={draft[field.key] ?? ''}
                  onChange={(html) => onChange(field.key, html)}
                  helperText={helperText}
                  error={Boolean(fieldError)}
                  disabled={disabled}
                  minHeight={field.key === 'ourStory' ? 200 : 140}
                  maxHeight={field.key === 'ourStory' ? 320 : 240}
                />
              ) : (
                <TextField
                  key={field.key}
                  fullWidth
                  size="small"
                  label={field.label}
                  type={field.type === 'text' ? 'text' : field.type}
                  multiline={Boolean(field.multiline)}
                  minRows={field.multiline ? 3 : undefined}
                  value={fieldValue ?? ''}
                  onChange={(e) => onChange(field.key, e.target.value)}
                  helperText={helperText}
                  error={Boolean(fieldError)}
                  disabled={disabled}
                />
              );
            })}
          </Stack>
        </Box>
      ))}
    </Box>
  );
}

CompanyProfileEditor.propTypes = {
  draft: PropTypes.object.isRequired,
  onChange: PropTypes.func.isRequired,
  disabled: PropTypes.bool,
  groups: PropTypes.arrayOf(PropTypes.string),
  showLogo: PropTypes.bool,
  showGroupTitles: PropTypes.bool,
  fieldErrors: PropTypes.object,
};

export default CompanyProfileEditor;
