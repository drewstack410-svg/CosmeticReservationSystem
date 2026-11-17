import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import {
  Alert,
  Box,
  Button,
  Chip,
  Paper,
  Stack,
  Typography,
} from '@mui/material';
import { Save } from '@mui/icons-material';
import { useAuth } from '../../contexts/AuthContext';
import { useCompany } from '../../contexts/CompanyProvider';
import { useRefreshAppTheme, useThemePaletteVersion } from '../../contexts/ThemePaletteProvider';
import { resetCompany, saveCompany } from '../../services/companyApi';
import { resetTheme, saveTheme } from '../../api/theme';
import CompanyProfileEditor from '../../components/theme/CompanyProfileEditor';
import HeroEditor from '../../components/theme/HeroEditor';
import PaletteEditor from '../../components/theme/PaletteEditor';
import ThemeResetConfirmDialog from '../../components/dialogs/ThemeResetConfirmDialog';
import ThemeSkeleton from '../../components/theme/ThemeSkeleton';
import { useLandingTheme } from '../../hooks/useLandingTheme';
import { defaultCompany } from '../../theme/company';
import { defaultPalette, palette, syncThemePalette } from '../../theme/colors';
import { normalizeHero, normalizeAuthAds } from '../../theme/hero';
import { displayFont } from '../../theme/landing';

import { validateThemeSettings } from '../../utils/validation';

const paletteStickyTop = { md: 'calc(72px + 5.75rem)' };
const paletteColumnWidth = { md: 300, lg: 320 };

function FooterPreviewStrip() {
  useThemePaletteVersion();

  return (
    <Box
      sx={{
        mt: 2,
        p: 2,
        bgcolor: palette.footerBackground,
        color: palette.footerText,
        border: `1px solid ${palette.footerBorder}`,
      }}
    >
      <Typography
        sx={{
          color: palette.footerHeading,
          fontFamily: displayFont,
          fontSize: '1rem',
          mb: 0.5,
        }}
      >
        Footer preview
      </Typography>
      <Typography sx={{ color: palette.footerTextMuted, fontSize: '0.8125rem' }}>
        Muted link sample
      </Typography>
    </Box>
  );
}

function ThemeSectionPanel({ title, description, children, sx = {} }) {
  const {
    themePagePanel,
    themePageSectionTitle,
    themePageDescription,
    themePageForm,
  } = useLandingTheme();

  return (
    <Paper variant="outlined" elevation={0} sx={{ ...themePagePanel, ...sx }}>
      <Typography component="h2" sx={themePageSectionTitle}>
        {title}
      </Typography>
      {description && (
        <Typography component="p" sx={themePageDescription}>
          {description}
        </Typography>
      )}
      <Box sx={themePageForm}>{children}</Box>
    </Paper>
  );
}

ThemeSectionPanel.propTypes = {
  title: PropTypes.string.isRequired,
  description: PropTypes.string,
  children: PropTypes.node.isRequired,
  sx: PropTypes.object,
};

function PalettePanel({ draft, onChange, disabled, fieldErrors = {}, previewing = false }) {
  return (
    <ThemeSectionPanel
      title="Palette"
      description="Customize app colors. Sidebar, page background, and dashboard header update live as you edit. Navbar colors apply to the dashboard header and landing page only. Footer colors apply on the public site. Save to keep changes."
    >
      {previewing && (
        <Chip
          label="Previewing"
          size="small"
          color="primary"
          variant="outlined"
          sx={{ mb: 1.5, borderRadius: 0 }}
        />
      )}
      <PaletteEditor
        draft={draft}
        onChange={onChange}
        disabled={disabled}
        compact
        fieldErrors={fieldErrors}
      />
      <FooterPreviewStrip />
    </ThemeSectionPanel>
  );
}

function ContactPanel({ draft, onChange, disabled, fieldErrors = {} }) {
  return (
    <ThemeSectionPanel
      title="Contact"
      description="Email, phone, address, and hours shown on the landing page and footer. Social links appear as icons in the footer when URLs are provided."
    >
      <CompanyProfileEditor
        draft={draft}
        onChange={onChange}
        disabled={disabled}
        groups={['Contact', 'Social links']}
        showLogo={false}
        showGroupTitles={false}
        fieldErrors={fieldErrors}
      />
    </ThemeSectionPanel>
  );
}

function MapPanel({ draft, onChange, disabled, fieldErrors = {} }) {
  const { colors, themePagePanel } = useLandingTheme();
  const mapUrl = draft.mapEmbedUrl?.trim();
  const locationLabel = [draft.address, draft.city].filter(Boolean).join(', ');

  return (
    <ThemeSectionPanel
      title="Map"
      description="Google Maps embed and directions link shown in the contact section."
    >
      <Typography
        component="span"
        sx={{
          display: 'block',
          letterSpacing: '0.12em',
          textTransform: 'uppercase',
          fontSize: '0.68rem',
          fontWeight: 500,
          color: colors.roseGold,
          mb: 1,
        }}
      >
        Preview
      </Typography>
      <Paper variant="outlined" elevation={0} sx={{ ...themePagePanel, p: 0, mb: 2, overflow: 'hidden' }}>
        <Box
          sx={{
            px: 1.25,
            py: 1,
            borderBottom: `1px solid ${colors.divider}`,
            bgcolor: colors.cream,
          }}
        >
          <Typography variant="caption" fontWeight={600} sx={{ display: 'block', color: colors.charcoal }}>
            Find us on the map
          </Typography>
          <Typography variant="caption" sx={{ display: 'block', color: colors.muted }}>
            {locationLabel || 'Address and city will appear here'}
          </Typography>
        </Box>
        {mapUrl ? (
          <Box
            component="iframe"
            title={`${draft.companyName || 'Company'} office location preview`}
            src={mapUrl}
            loading="lazy"
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
            sx={{
              width: '100%',
              height: 200,
              border: 0,
              display: 'block',
            }}
          />
        ) : (
          <Box
            sx={{
              height: 200,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              bgcolor: colors.blush,
              px: 2,
              textAlign: 'center',
            }}
          >
            <Typography variant="caption" sx={{ color: colors.muted }}>
              Add a map embed URL below to preview the map.
            </Typography>
          </Box>
        )}
      </Paper>

      <CompanyProfileEditor
        draft={draft}
        onChange={onChange}
        disabled={disabled}
        groups={['Map']}
        showLogo={false}
        showGroupTitles={false}
        fieldErrors={fieldErrors}
      />
    </ThemeSectionPanel>
  );
}

function Theme() {
  const { currentUser } = useAuth();
  const { company, loading, refreshCompany } = useCompany();
  const refreshAppTheme = useRefreshAppTheme();
  const savedPaletteRef = useRef({ ...palette });
  const paletteDraftRef = useRef({ ...palette });
  const {
    themePageToolbar,
    themePageTitle,
    themePageCaption,
    themePagePrimaryButton,
    themePageOutlinedButton,
  } = useLandingTheme();
  const [profileDraft, setProfileDraft] = useState(() => ({ ...company }));
  const [paletteDraft, setPaletteDraft] = useState(() => ({ ...palette }));
  const [savedPalette, setSavedPalette] = useState(() => ({ ...palette }));
  const [draftReady, setDraftReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [resetDialogOpen, setResetDialogOpen] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [validationError, setValidationError] = useState('');
  const [fieldErrors, setFieldErrors] = useState({});

  const applyLivePalettePreview = (draft) => {
    paletteDraftRef.current = draft;
    syncThemePalette(draft);
    refreshAppTheme();
  };

  useEffect(() => {
    if (loading) {
      setDraftReady(false);
      return;
    }
    const snapshot = { ...palette };
    paletteDraftRef.current = snapshot;
    setProfileDraft({ ...company });
    setPaletteDraft(snapshot);
    setSavedPalette(snapshot);
    savedPaletteRef.current = snapshot;
    setDraftReady(true);
  }, [loading, company]);

  useLayoutEffect(() => {
    if (!draftReady) return;
    applyLivePalettePreview(paletteDraftRef.current);
  }, [draftReady]);

  useEffect(() => () => {
    syncThemePalette(savedPaletteRef.current);
    refreshAppTheme();
  }, [refreshAppTheme]);

  const profileHasChanges = useMemo(
    () =>
      Object.keys(defaultCompany).some((key) => {
        if (key === 'hero') {
          return (
            JSON.stringify(normalizeHero(profileDraft.hero))
            !== JSON.stringify(normalizeHero(company.hero, company.heroSlides))
          );
        }
        if (key === 'authAds') {
          return (
            JSON.stringify(normalizeAuthAds(profileDraft.authAds))
            !== JSON.stringify(normalizeAuthAds(company.authAds, company))
          );
        }
        return profileDraft[key] !== company[key];
      }),
    [profileDraft, company],
  );

  const paletteHasChanges = useMemo(
    () => Object.keys(defaultPalette).some((key) => paletteDraft[key] !== savedPalette[key]),
    [paletteDraft, savedPalette],
  );

  const hasChanges = profileHasChanges || paletteHasChanges;

  const clearFeedback = () => {
    setMessage('');
    setError('');
    setValidationError('');
    setFieldErrors({});
  };

  const handleProfileChange = (key, value) => {
    setProfileDraft((prev) => {
      if (!key.includes('.')) {
        return { ...prev, [key]: value };
      }
      const parts = key.split('.');
      const root = { ...prev };
      let cursor = root;
      for (let i = 0; i < parts.length - 1; i += 1) {
        const part = parts[i];
        cursor[part] = { ...(cursor[part] || {}) };
        cursor = cursor[part];
      }
      cursor[parts[parts.length - 1]] = value;
      return root;
    });
    clearFeedback();
  };

  const handlePaletteChange = (key, value) => {
    const next = { ...paletteDraftRef.current, [key]: value };
    setPaletteDraft(next);
    applyLivePalettePreview(next);
    clearFeedback();
  };

  const handleSave = async () => {
    setError('');
    setMessage('');
    setValidationError('');

    if (!hasChanges) {
      setMessage('No changes to save.');
      return;
    }

    const validation = validateThemeSettings({
      profile: profileDraft,
      palette: paletteDraft,
    });

    if (!validation.valid) {
      setFieldErrors(validation.fieldErrors);
      setValidationError(validation.formError);
      return;
    }

    setFieldErrors({});
    setBusy(true);

    try {
      await Promise.all([
        saveCompany({
          profile: profileDraft,
          updatedBy: currentUser?.uid || null,
        }),
        saveTheme({
          palette: paletteDraft,
          updatedBy: currentUser?.uid || null,
        }),
      ]);

      syncThemePalette(paletteDraft);
      refreshAppTheme();
      const merged = await refreshCompany();
      const savedSnapshot = { ...paletteDraft };
      savedPaletteRef.current = savedSnapshot;
      paletteDraftRef.current = savedSnapshot;
      setSavedPalette(savedSnapshot);
      setProfileDraft({ ...merged });
      setPaletteDraft(savedSnapshot);
      setMessage('Theme settings saved successfully.');
    } catch (err) {
      setError(err.message || 'Failed to save theme settings.');
    } finally {
      setBusy(false);
    }
  };

  const handleReset = async () => {
    setBusy(true);
    setError('');
    setMessage('');
    setValidationError('');
    setFieldErrors({});

    try {
      await Promise.all([resetCompany(), resetTheme()]);
      syncThemePalette({});
      refreshAppTheme();
      const merged = await refreshCompany();
      const resetSnapshot = { ...defaultPalette };
      savedPaletteRef.current = resetSnapshot;
      paletteDraftRef.current = resetSnapshot;
      setSavedPalette(resetSnapshot);
      setProfileDraft({ ...merged });
      setPaletteDraft(resetSnapshot);
      setResetDialogOpen(false);
      setMessage('Theme settings reset to defaults.');
    } catch (err) {
      setError(err.message || 'Failed to reset theme settings.');
      setResetDialogOpen(false);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Box sx={{ width: '100%', position: 'relative' }}>
      {!draftReady ? (
        <ThemeSkeleton />
      ) : (
        <>
          <Paper variant="outlined" elevation={0} sx={themePageToolbar}>
            <Stack
              direction={{ xs: 'column', sm: 'row' }}
              spacing={1.5}
              alignItems={{ sm: 'center' }}
              justifyContent="space-between"
            >
              <Box>
                <Typography component="h1" sx={themePageTitle}>
                  Theme settings
                </Typography>
                <Typography component="p" sx={themePageCaption}>
                  {hasChanges ? 'Unsaved changes in profile and/or palette' : 'All settings synced'}
                </Typography>
              </Box>
              <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                <Button
                  size="small"
                  variant="outlined"
                  onClick={() => setResetDialogOpen(true)}
                  disabled={busy}
                  sx={{
                    ...themePageOutlinedButton,
                    borderColor: 'warning.main',
                    color: 'warning.main',
                    '&:hover': {
                      borderColor: 'warning.dark',
                      bgcolor: 'rgba(245, 158, 11, 0.08)',
                    },
                  }}
                >
                  Reset
                </Button>
                <Button
                  size="small"
                  variant="contained"
                  disableElevation
                  startIcon={<Save />}
                  onClick={handleSave}
                  disabled={busy || !hasChanges}
                  sx={themePagePrimaryButton}
                >
                  {busy ? 'Saving…' : 'Save'}
                </Button>
              </Stack>
            </Stack>
          </Paper>

          {error && <Alert severity="error" sx={{ mb: 2, borderRadius: 0 }}>{error}</Alert>}
          {validationError && <Alert severity="warning" sx={{ mb: 2, borderRadius: 0 }}>{validationError}</Alert>}
          {message && <Alert severity="success" sx={{ mb: 2, borderRadius: 0 }}>{message}</Alert>}

          <Box
            sx={{
              display: { xs: 'block', md: 'flex' },
              alignItems: 'flex-start',
              gap: { md: 2.5, lg: 3 },
            }}
          >
            <Stack spacing={3} sx={{ flex: 1, minWidth: 0 }}>
              <ThemeSectionPanel
                title="Profile"
                description="Company name, logo, and about content shown on the landing page and footer."
              >
                <CompanyProfileEditor
                  draft={profileDraft}
                  onChange={handleProfileChange}
                  disabled={busy}
                  groups={['About us', 'Landing page']}
                  fieldErrors={fieldErrors}
                />
              </ThemeSectionPanel>

              <ThemeSectionPanel
                title="Hero"
                description="Manage slides with landscape and mobile portrait images, preview, and slide 1 headline & description."
              >
                <HeroEditor
                  hero={profileDraft.hero}
                  onChange={(hero) => handleProfileChange('hero', hero)}
                  disabled={busy}
                  fieldErrors={fieldErrors}
                />
              </ThemeSectionPanel>

              <Box sx={{ display: { xs: 'block', md: 'none' } }}>
                <Stack spacing={3}>
                  <PalettePanel
                    draft={paletteDraft}
                    onChange={handlePaletteChange}
                    disabled={busy}
                    fieldErrors={fieldErrors.palette || {}}
                    previewing={paletteHasChanges}
                  />
                  <ContactPanel
                    draft={profileDraft}
                    onChange={handleProfileChange}
                    disabled={busy}
                    fieldErrors={fieldErrors}
                  />
                  <MapPanel
                    draft={profileDraft}
                    onChange={handleProfileChange}
                    disabled={busy}
                    fieldErrors={fieldErrors}
                  />
                </Stack>
              </Box>

              <ThemeSectionPanel
                title="Sign-in & sign-up ads"
                description="Portrait posters for the login and sign-up brand column. Up to 6 slides; the first 3 show in the editor row, then scroll horizontally for more."
              >
                <HeroEditor
                  hero={profileDraft.authAds}
                  onChange={(authAds) => handleProfileChange('authAds', authAds)}
                  disabled={busy}
                  uploadCollection="auth"
                  imagesOnly
                />
              </ThemeSectionPanel>
            </Stack>

            <Stack
              spacing={3}
              sx={{
                display: { xs: 'none', md: 'flex' },
                width: paletteColumnWidth,
                flexShrink: 0,
                position: 'sticky',
                top: paletteStickyTop,
                alignSelf: 'flex-start',
              }}
            >
              <PalettePanel
                draft={paletteDraft}
                onChange={handlePaletteChange}
                disabled={busy}
                fieldErrors={fieldErrors.palette || {}}
                previewing={paletteHasChanges}
              />
              <ContactPanel
                draft={profileDraft}
                onChange={handleProfileChange}
                disabled={busy}
                fieldErrors={fieldErrors}
              />
              <MapPanel
                draft={profileDraft}
                onChange={handleProfileChange}
                disabled={busy}
                fieldErrors={fieldErrors}
              />
            </Stack>
          </Box>

          <ThemeResetConfirmDialog
            open={resetDialogOpen}
            onClose={() => setResetDialogOpen(false)}
            onConfirm={handleReset}
            loading={busy}
          />
        </>
      )}
    </Box>
  );
}

export default Theme;
