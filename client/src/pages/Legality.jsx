import { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Chip,
  Paper,
  Stack,
  Tab,
  Tabs,
  Typography,
} from '@mui/material';
import { Gavel, Restore, Save } from '@mui/icons-material';
import { useAuth } from '../contexts/AuthContext';
import { fetchSettings, saveLegalSettings } from '../api/settings';
import TermsEditor from '../components/editors/TermsEditor';
import LegalitySkeleton from '../components/skeletons/LegalitySkeleton';
import { palette } from '../theme/colors';
import { normalizeTermsAndConditions } from '../theme/settings';
import { validateLegalSections } from '../utils/validation';
import {
  cloneDefaultLegalSections,
  getDefaultCookiePolicySections,
  getDefaultPrivacyPolicySections,
  getDefaultTermsOfServiceSections,
  getLegalDefaultsFactory,
  hasPublishedLegalSections,
  normalizeLegalContent,
  resolveLegalEditorSections,
} from '../theme/legalContent';

const sectionPaperSx = {
  p: 2,
  borderColor: palette.border,
  bgcolor: palette.paper,
};

const TAB_KEYS = ['privacy', 'termsOfService', 'cookies', 'signupTerms'];

const TAB_CONFIG = {
  privacy: {
    label: 'Privacy Policy',
    savedKey: 'privacy',
    hasDefaults: true,
    description: 'Content shown on the public Privacy Policy page. Use {{companyName}} and {{email}} as placeholders.',
    emptyMessage: 'No privacy sections yet. Add a section or restore defaults.',
  },
  termsOfService: {
    label: 'Terms of Service',
    savedKey: 'termsOfService',
    hasDefaults: true,
    description: 'Content shown on the public Terms of Service page. Use {{companyName}} and {{email}} as placeholders.',
    emptyMessage: 'No terms sections yet. Add a section or restore defaults.',
  },
  cookies: {
    label: 'Cookie Policy',
    savedKey: 'cookies',
    hasDefaults: true,
    description: 'Content shown on the public Cookie Policy page. Use {{companyName}} and {{email}} as placeholders.',
    emptyMessage: 'No cookie policy sections yet. Add a section or restore defaults.',
  },
  signupTerms: {
    label: 'Terms & Conditions',
    savedKey: 'signupTerms',
    hasDefaults: false,
    requireAtLeastOne: false,
    description: 'Shown during sign-up — users accept on the first step via a dialog. Create sections with a title and details.',
    emptyMessage: 'No terms yet. Add a section with a title and details for sign-up users to accept.',
  },
};

function TabToolbar({
  title,
  sectionCount,
  statusCaption,
  onRestoreDefaults,
  onSave,
  restoreDisabled,
  saveDisabled,
  saving,
}) {
  return (
    <Stack
      direction={{ xs: 'column', sm: 'row' }}
      spacing={1.5}
      alignItems={{ sm: 'center' }}
      justifyContent="space-between"
      sx={{ mb: 2 }}
    >
      <Box>
        <Typography variant="subtitle1" fontWeight={600}>
          {title}
        </Typography>
        <Typography variant="caption" color="text.secondary">
          {statusCaption}
        </Typography>
      </Box>
      <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap alignItems="center">
        <Chip
          size="small"
          icon={<Gavel sx={{ fontSize: '16px !important' }} />}
          label={`${sectionCount} section${sectionCount === 1 ? '' : 's'}`}
          variant="outlined"
        />
        <Button
          size="small"
          variant="outlined"
          startIcon={<Restore />}
          onClick={onRestoreDefaults}
          disabled={restoreDisabled}
        >
          Restore defaults
        </Button>
        <Button
          size="small"
          variant="contained"
          startIcon={<Save />}
          onClick={onSave}
          disabled={saveDisabled}
        >
          {saving ? 'Saving…' : 'Save'}
        </Button>
      </Stack>
    </Stack>
  );
}

function Legality() {
  const { currentUser } = useAuth();
  const [activeTab, setActiveTab] = useState('privacy');
  const [privacyDraft, setPrivacyDraft] = useState(() => getDefaultPrivacyPolicySections());
  const [termsOfServiceDraft, setTermsOfServiceDraft] = useState(() => getDefaultTermsOfServiceSections());
  const [cookiesDraft, setCookiesDraft] = useState(() => getDefaultCookiePolicySections());
  const [signupTermsDraft, setSignupTermsDraft] = useState([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [snapshot, setSnapshot] = useState('');
  const [hasSavedContent, setHasSavedContent] = useState({
    privacy: false,
    termsOfService: false,
    cookies: false,
    signupTerms: false,
  });
  const [sectionErrors, setSectionErrors] = useState({});
  const [validationError, setValidationError] = useState('');

  const applyLoadedContent = (data) => {
    const legal = normalizeLegalContent(data?.legalContent);
    const privacy = resolveLegalEditorSections(
      legal.privacyPolicy,
      getDefaultPrivacyPolicySections,
    );
    const termsOfService = resolveLegalEditorSections(
      legal.termsOfService,
      getDefaultTermsOfServiceSections,
    );
    const cookies = resolveLegalEditorSections(
      legal.cookiePolicy,
      getDefaultCookiePolicySections,
    );
    const signupTerms = normalizeTermsAndConditions(data?.termsAndConditions);

    setPrivacyDraft(privacy);
    setTermsOfServiceDraft(termsOfService);
    setCookiesDraft(cookies);
    setSignupTermsDraft(signupTerms);
    setSnapshot(JSON.stringify({ privacy, termsOfService, cookies, signupTerms }));
    setHasSavedContent({
      privacy: hasPublishedLegalSections(legal.privacyPolicy),
      termsOfService: hasPublishedLegalSections(legal.termsOfService),
      cookies: hasPublishedLegalSections(legal.cookiePolicy),
      signupTerms: hasPublishedLegalSections(signupTerms),
    });
  };

  useEffect(() => {
    let active = true;

    const load = async () => {
      setLoading(true);
      setError('');

      try {
        const data = await fetchSettings();
        if (!active) return;
        applyLoadedContent(data);
      } catch (err) {
        if (active) {
          setError(err.message || 'Failed to load legality settings.');
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    };

    load();

    return () => {
      active = false;
    };
  }, []);

  const draftByTab = useMemo(() => ({
    privacy: privacyDraft,
    termsOfService: termsOfServiceDraft,
    cookies: cookiesDraft,
    signupTerms: signupTermsDraft,
  }), [privacyDraft, termsOfServiceDraft, cookiesDraft, signupTermsDraft]);

  const setDraftByTab = {
    privacy: setPrivacyDraft,
    termsOfService: setTermsOfServiceDraft,
    cookies: setCookiesDraft,
    signupTerms: setSignupTermsDraft,
  };

  const tabChanges = useMemo(() => {
    if (!snapshot) {
      return TAB_KEYS.reduce((acc, key) => ({ ...acc, [key]: false }), {});
    }

    const saved = JSON.parse(snapshot);
    return TAB_KEYS.reduce((acc, key) => ({
      ...acc,
      [key]: JSON.stringify(draftByTab[key]) !== JSON.stringify(saved[key]),
    }), {});
  }, [draftByTab, snapshot]);

  const clearFeedback = () => {
    setMessage('');
    setError('');
    setValidationError('');
    setSectionErrors({});
  };

  const handleTabChange = (_, value) => {
    setActiveTab(value);
    setSectionErrors({});
    setValidationError('');
  };

  const handleDraftChange = (tabKey, nextDraft) => {
    setDraftByTab[tabKey](nextDraft);
    setSectionErrors({});
    setValidationError('');
    clearFeedback();
  };

  const handleRestoreDefaults = (tabKey) => {
    if (tabKey === 'signupTerms') {
      setSignupTermsDraft([]);
      clearFeedback();
      return;
    }

    const kind = tabKey === 'privacy'
      ? 'privacyPolicy'
      : tabKey === 'termsOfService'
        ? 'termsOfService'
        : 'cookiePolicy';
    setDraftByTab[tabKey](cloneDefaultLegalSections(getLegalDefaultsFactory(kind)()));
    clearFeedback();
  };

  const handleSave = async (tabKey) => {
    const hasChanges = TAB_KEYS.some((key) => tabChanges[key]);
    if (!hasChanges) return;

    const draft = draftByTab[tabKey];
    const config = TAB_CONFIG[tabKey];
    const validation = validateLegalSections(draft, {
      requireAtLeastOne: Boolean(config.requireAtLeastOne),
    });

    if (!validation.valid) {
      setSectionErrors(validation.sectionErrors);
      setValidationError(
        validation.formError || `Fix the highlighted fields in ${config.label} before saving.`,
      );
      return;
    }

    setBusy(true);
    setError('');
    setMessage('');
    setValidationError('');
    setSectionErrors({});

    try {
      const data = await saveLegalSettings({
        legalContent: {
          privacyPolicy: privacyDraft,
          termsOfService: termsOfServiceDraft,
          cookiePolicy: cookiesDraft,
        },
        termsAndConditions: signupTermsDraft,
        updatedBy: currentUser?.uid || null,
      });

      applyLoadedContent(data);
      setMessage(`${config.label} saved.`);
    } catch (err) {
      setError(err.message || 'Failed to save legality content.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <Box sx={{ width: '100%' }}>
      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      {message && <Alert severity="success" sx={{ mb: 2 }}>{message}</Alert>}

      {loading ? (
        <LegalitySkeleton />
      ) : (
      <Paper variant="outlined" sx={sectionPaperSx}>
        <Tabs
          value={activeTab}
          onChange={handleTabChange}
          sx={{ mb: 2, borderBottom: 1, borderColor: 'divider' }}
          variant="scrollable"
          scrollButtons="auto"
        >
          <Tab value="privacy" label="Privacy Policy" />
          <Tab value="termsOfService" label="Terms of Service" />
          <Tab value="cookies" label="Cookie Policy" />
          <Tab value="signupTerms" label="Terms & Conditions" />
        </Tabs>

        {TAB_KEYS.map((tabKey) => {
          if (tabKey !== activeTab) return null;

          const config = TAB_CONFIG[tabKey];
          const draft = draftByTab[tabKey];
          const sectionCount = draft.filter(
            (section) => section.title?.trim() && section.details?.trim(),
          ).length;
          const showingDefaults = config.hasDefaults && !hasSavedContent[config.savedKey];
          const tabHasChanges = tabChanges[tabKey];

          return (
            <Box key={tabKey}>
              <TabToolbar
                title={config.label}
                sectionCount={sectionCount}
                statusCaption={tabHasChanges ? 'Unsaved changes' : 'All changes saved'}
                onRestoreDefaults={() => handleRestoreDefaults(tabKey)}
                onSave={() => handleSave(tabKey)}
                restoreDisabled={loading || busy}
                saveDisabled={loading || busy || !tabHasChanges}
                saving={busy}
              />

              <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                {config.description}
              </Typography>

              {validationError && (
                <Alert severity="warning" sx={{ mb: 2 }}>
                  {validationError}
                </Alert>
              )}

              {showingDefaults && !loading && (
                <Alert severity="info" sx={{ mb: 2 }}>
                  Showing default content. Edit and save to publish your own version.
                </Alert>
              )}

              <TermsEditor
                terms={draft}
                onChange={(nextDraft) => handleDraftChange(tabKey, nextDraft)}
                disabled={loading || busy}
                emptyMessage={config.emptyMessage}
                sectionErrors={sectionErrors}
              />
            </Box>
          );
        })}
      </Paper>
      )}
    </Box>
  );
}

export default Legality;
