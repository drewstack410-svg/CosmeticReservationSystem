import { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Checkbox,
  Chip,
  Divider,
  FormControlLabel,
  Paper,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import { Email, Save } from '@mui/icons-material';
import { useAuth } from '../contexts/AuthContext';
import {
  fetchSettings,
  saveSettings,
  sendSmtpTestEmail,
} from '../api/settings';
import { palette } from '../theme/colors';
import {
  defaultSmtpSettings,
  normalizeSmtpSettings,
  SMTP_PASSWORD_MASK,
} from '../theme/settings';
import PasswordField from '../components/fields/PasswordField';

const sectionPaperSx = {
  p: 2,
  borderColor: palette.border,
  bgcolor: palette.paper,
};

function Settings() {
  const { currentUser } = useAuth();
  const [smtpDraft, setSmtpDraft] = useState(() => ({ ...defaultSmtpSettings }));
  const [passwordInput, setPasswordInput] = useState('');
  const [configured, setConfigured] = useState(false);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [testing, setTesting] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [smtpSnapshot, setSmtpSnapshot] = useState('');

  useEffect(() => {
    let active = true;

    const load = async () => {
      setLoading(true);
      setError('');
      try {
        const data = await fetchSettings();
        if (!active) return;
        const smtp = normalizeSmtpSettings(data?.smtp);
        setSmtpDraft(smtp);
        setConfigured(Boolean(data?.configured));
        setPasswordInput(smtp.hasPassword ? SMTP_PASSWORD_MASK : '');
        setSmtpSnapshot(JSON.stringify(smtp));
      } catch (err) {
        if (active) {
          setError(err.message || 'Failed to load settings.');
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

  const hasChanges = useMemo(
    () => JSON.stringify(smtpDraft) !== smtpSnapshot || (
      passwordInput !== '' && passwordInput !== SMTP_PASSWORD_MASK
    ),
    [smtpDraft, smtpSnapshot, passwordInput],
  );

  const statusCaption = useMemo(() => {
    if (hasChanges) return 'Unsaved changes';
    return 'All settings saved';
  }, [hasChanges]);

  const clearFeedback = () => {
    setMessage('');
    setError('');
  };

  const updateSmtpField = (key, value) => {
    setSmtpDraft((prev) => ({ ...prev, [key]: value }));
    clearFeedback();
  };

  const handleSave = async () => {
    if (!hasChanges) return;

    setBusy(true);
    setError('');
    setMessage('');

    try {
      const pass = passwordInput === SMTP_PASSWORD_MASK ? SMTP_PASSWORD_MASK : passwordInput;
      const data = await saveSettings({
        smtp: { ...smtpDraft, pass },
        updatedBy: currentUser?.uid || null,
      });

      const smtp = normalizeSmtpSettings(data?.smtp);
      setSmtpDraft(smtp);
      setConfigured(Boolean(data?.configured));
      setPasswordInput(smtp.hasPassword ? SMTP_PASSWORD_MASK : '');
      setSmtpSnapshot(JSON.stringify(smtp));
      setMessage('Settings saved.');
    } catch (err) {
      setError(err.message || 'Failed to save settings.');
    } finally {
      setBusy(false);
    }
  };

  const handleTestEmail = async () => {
    setTesting(true);
    setError('');
    setMessage('');

    try {
      const result = await sendSmtpTestEmail();
      setMessage(result.message || 'Test email sent.');
    } catch (err) {
      setError(err.message || 'Failed to send test email.');
    } finally {
      setTesting(false);
    }
  };

  return (
    <Box sx={{ width: '100%', maxWidth: 560 }}>
      <Paper
        variant="outlined"
        sx={{
          p: 2,
          mb: 3,
          borderColor: palette.border,
          bgcolor: palette.paper,
          position: 'sticky',
          top: { sm: 72 },
          zIndex: 1,
        }}
      >
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          spacing={1.5}
          alignItems={{ sm: 'center' }}
          justifyContent="space-between"
        >
          <Box>
            <Typography variant="subtitle1" fontWeight={600}>
              Settings
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {statusCaption}
            </Typography>
          </Box>
          <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap alignItems="center">
            <Chip
              size="small"
              icon={<Email sx={{ fontSize: '16px !important' }} />}
              label={configured ? 'SMTP ready' : 'SMTP needed'}
              color={configured ? 'success' : 'warning'}
              variant="outlined"
            />
            <Button
              size="small"
              variant="contained"
              startIcon={<Save />}
              onClick={handleSave}
              disabled={loading || busy || !hasChanges}
            >
              {busy ? 'Saving…' : 'Save'}
            </Button>
          </Stack>
        </Stack>
      </Paper>

      {error && <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert>}
      {message && <Alert severity="success" sx={{ mb: 2 }}>{message}</Alert>}

      <Paper variant="outlined" sx={sectionPaperSx}>
        <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 0.5 }}>
          <Email sx={{ fontSize: 20, color: 'primary.main' }} />
          <Typography variant="h6" fontWeight={600}>
            Email (SMTP)
          </Typography>
        </Stack>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
          Powers signup verification and forgot-password codes.
        </Typography>

        <Stack spacing={2}>
          <Box>
            <Typography variant="caption" color="text.secondary" fontWeight={700} sx={{ mb: 1, display: 'block' }}>
              Server
            </Typography>
            <Stack spacing={1.5}>
              <TextField
                label="SMTP host"
                value={smtpDraft.host}
                onChange={(event) => updateSmtpField('host', event.target.value)}
                placeholder="smtp.gmail.com"
                disabled={loading || busy}
                fullWidth
                size="small"
              />
              <Stack direction="row" spacing={1.5} alignItems="center">
                <TextField
                  label="Port"
                  type="number"
                  value={smtpDraft.port}
                  onChange={(event) => updateSmtpField('port', Number(event.target.value))}
                  disabled={loading || busy}
                  size="small"
                  sx={{ width: 100 }}
                />
                <FormControlLabel
                  control={(
                    <Checkbox
                      checked={smtpDraft.secure}
                      onChange={(event) => updateSmtpField('secure', event.target.checked)}
                      disabled={loading || busy}
                      size="small"
                    />
                  )}
                  label={<Typography variant="body2">SSL/TLS</Typography>}
                  sx={{ m: 0 }}
                />
              </Stack>
            </Stack>
          </Box>

          <Divider />

          <Box>
            <Typography variant="caption" color="text.secondary" fontWeight={700} sx={{ mb: 1, display: 'block' }}>
              Credentials
            </Typography>
            <Stack spacing={1.5}>
              <TextField
                label="SMTP user"
                value={smtpDraft.user}
                onChange={(event) => updateSmtpField('user', event.target.value)}
                disabled={loading || busy}
                fullWidth
                size="small"
                autoComplete="off"
              />
              <PasswordField
                label="SMTP password"
                value={passwordInput}
                onChange={(event) => setPasswordInput(event.target.value)}
                placeholder={smtpDraft.hasPassword ? 'Leave unchanged' : 'App password'}
                disabled={loading || busy}
                fullWidth
                size="small"
                autoComplete="new-password"
              />
            </Stack>
          </Box>

          <Divider />

          <Box>
            <Typography variant="caption" color="text.secondary" fontWeight={700} sx={{ mb: 1, display: 'block' }}>
              Sender
            </Typography>
            <Stack spacing={1.5}>
              <TextField
                label="From address"
                value={smtpDraft.from}
                onChange={(event) => updateSmtpField('from', event.target.value)}
                placeholder="Your App Name <noreply@domain.com>"
                disabled={loading || busy}
                fullWidth
                size="small"
              />
              <TextField
                label="App name"
                value={smtpDraft.appName}
                onChange={(event) => updateSmtpField('appName', event.target.value)}
                disabled={loading || busy}
                fullWidth
                size="small"
                helperText="Used in email subjects."
              />
            </Stack>
          </Box>

          <Button
            size="small"
            variant="outlined"
            onClick={handleTestEmail}
            disabled={loading || busy || testing || !configured}
            fullWidth
            sx={{ mt: 0.5 }}
          >
            {testing ? 'Sending…' : 'Send test email'}
          </Button>
        </Stack>
      </Paper>
    </Box>
  );
}

export default Settings;
