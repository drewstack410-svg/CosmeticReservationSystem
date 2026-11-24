import {
  Avatar,
  Box,
  Chip,
  Grid,
  Paper,
  Stack,
  Typography,
} from '@mui/material';
import {
  CheckCircle,
  CalendarToday,
  Devices,
  Group,
  Language,
  OpenInNew,
  RemoveCircleOutline,
  VpnKey,
} from '@mui/icons-material';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useLicense } from '../contexts/LicenseContext';
import {
  formatLicenseExpiration,
  formatLimitationValue,
  getLicenseExpirationSublabel,
  getLicenseLimitations,
  getLicensePlatforms,
  getSeatActivationCount,
  getSeatDeviceLimit,
  getSeatEmail,
  isLicenseDataValid,
} from '../api/license';
import MessageDialog from '../components/dialogs/MessageDialog';
import NewSystemButton from '../components/buttons/NewSystemButton';
import LicenseActivateQr from '../components/LicenseActivateQr';

const paperSx = {
  borderColor: 'divider',
  bgcolor: 'background.paper',
  borderRadius: 2,
};

function DetailItem({ label, value }) {
  if (value === undefined || value === null || value === '') return null;

  return (
    <Box>
      <Typography variant="caption" color="text.secondary" display="block" gutterBottom>
        {label}
      </Typography>
      <Typography variant="body2" fontWeight={600}>
        {value}
      </Typography>
    </Box>
  );
}

function StatCard({ icon: Icon, label, value, sublabel }) {
  if (value === undefined || value === null || value === '') return null;

  return (
    <Paper variant="outlined" sx={{ ...paperSx, p: 2, height: '100%' }}>
      <Stack direction="row" spacing={1.25} alignItems="flex-start">
        <Box
          sx={{
            width: 36,
            height: 36,
            borderRadius: 1.5,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            bgcolor: 'action.hover',
            color: 'primary.main',
            flexShrink: 0,
          }}
        >
          <Icon sx={{ fontSize: 20 }} />
        </Box>
        <Box sx={{ minWidth: 0 }}>
          <Typography variant="caption" color="text.secondary" display="block">
            {label}
          </Typography>
          <Typography variant="h6" fontWeight={700} lineHeight={1.2}>
            {value}
          </Typography>
          {sublabel && (
            <Typography variant="caption" color="text.secondary">
              {sublabel}
            </Typography>
          )}
        </Box>
      </Stack>
    </Paper>
  );
}

function SectionCard({ title, children }) {
  return (
    <Paper variant="outlined" sx={{ ...paperSx, p: 2.5, height: '100%' }}>
      <Typography variant="subtitle1" fontWeight={700} sx={{ mb: 2 }}>
        {title}
      </Typography>
      {children}
    </Paper>
  );
}

function LicenseDetails() {
  const navigate = useNavigate();
  const { license, loading, error, isExpired } = useLicense();
  const [errorDismissed, setErrorDismissed] = useState(false);

  const systemDetails = license?.systemDetails;
  const planDetails = license?.planDetails;
  const limitations = getLicenseLimitations(license);
  const platforms = getLicensePlatforms(license);
  const systemName = license?.systemName || systemDetails?.name || 'License';
  const planName = license?.plan || planDetails?.name;
  const priceDisplay = planDetails?.activePriceDisplay || planDetails?.monthlyDisplay;
  const billingCycle = license?.billingCycle || planDetails?.billingCycle;
  const statusColor = license?.subscriptionStatus === 'active' ? 'success' : 'default';
  const isSubscriptionActive =
    String(license?.subscriptionStatus || '').toLowerCase() === 'active';
  const isActivated = Boolean(license) && isLicenseDataValid(license);
  const platformDisplay = platforms.length > 0
    ? platforms.map((platform) => platform.name).join(', ')
    : systemDetails?.platformSupport;
  const expirationDisplay = formatLicenseExpiration(license);
  const expirationSublabel = getLicenseExpirationSublabel(license) || 'until renewal';
  const seatLabel = license?.activationCount != null && license?.userLimit != null
    ? `${license.activationCount} / ${license.userLimit}`
    : (license?.registeredCount ?? license?.activationCount);

  useEffect(() => {
    setErrorDismissed(false);
  }, [error]);

  useEffect(() => {
    if (!loading && isExpired) {
      navigate('/license-expired', { replace: true });
    }
  }, [isExpired, loading, navigate]);

  if (loading) {
    return null;
  }

  if (!license && !loading) {
    return (
      <Box>
        <Stack direction="row" justifyContent="flex-end" sx={{ mb: 2 }}>
          <NewSystemButton />
        </Stack>
        <MessageDialog
          open
          severity="warning"
          message="No active DrewStack subscription found for this shop."
          onClose={() => navigate('/license')}
          confirmLabel="Check subscription"
        />
      </Box>
    );
  }

  return (
    <Stack spacing={2}>
      <MessageDialog
        open={Boolean(error) && !errorDismissed}
        severity="error"
        message={error}
        onClose={() => setErrorDismissed(true)}
      />

      {isActivated && (
        <Stack direction="row" spacing={1} alignItems="center">
          <CheckCircle color="success" fontSize="small" />
          <Typography variant="body2" color="success.main" fontWeight={600}>
            Subscription active for this shop.
          </Typography>
        </Stack>
      )}

      <Paper
        variant="outlined"
        sx={{
          ...paperSx,
          p: { xs: 2, sm: 2.5 },
          bgcolor: 'action.hover',
        }}
      >
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          spacing={2}
          alignItems={{ xs: 'stretch', sm: 'center' }}
          justifyContent="space-between"
          sx={{ minWidth: 0 }}
        >
          <Stack direction="row" spacing={2} alignItems="center" sx={{ minWidth: 0, flex: 1 }}>
            <Avatar
              src={systemDetails?.icon}
              alt={systemName}
              variant="rounded"
              sx={{
                width: 56,
                height: 56,
                bgcolor: 'background.paper',
                color: 'primary.main',
                flexShrink: 0,
              }}
            >
              <VpnKey />
            </Avatar>
            <Box sx={{ minWidth: 0 }}>
              <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" sx={{ mb: 0.5 }}>
                <Typography variant="h6" fontWeight={700} noWrap>
                  {systemName}
                </Typography>
                {isActivated && (
                  <Chip
                    icon={<CheckCircle sx={{ fontSize: '16px !important' }} />}
                    label="Active"
                    size="small"
                    color="success"
                  />
                )}
                {license?.subscriptionStatus && (
                  <Chip
                    label={license.subscriptionStatus}
                    size="small"
                    color={statusColor}
                    sx={{ textTransform: 'capitalize' }}
                  />
                )}
              </Stack>
              <Typography variant="body2" color="text.secondary">
                {[systemDetails?.category, systemDetails?.status].filter(Boolean).join(' · ')}
              </Typography>
              {(planName || priceDisplay) && (
                <Typography variant="body2" sx={{ mt: 0.5 }}>
                  {planName && <Box component="span" fontWeight={600}>{planName}</Box>}
                  {planName && priceDisplay ? ' · ' : ''}
                  {priceDisplay}
                  {billingCycle ? ` / ${billingCycle}` : ''}
                </Typography>
              )}
            </Box>
          </Stack>
          <Box
            sx={{
              display: 'flex',
              justifyContent: { xs: 'stretch', sm: 'flex-end' },
              '& .MuiButton-root': { width: { xs: '100%', sm: 'auto' } },
            }}
          >
            <NewSystemButton isActive={isSubscriptionActive} />
          </Box>
        </Stack>
      </Paper>

      <Grid container spacing={2}>
        <Grid size={{ xs: 6, sm: 3 }}>
          <StatCard
            icon={Devices}
            label="Devices used"
            value={seatLabel}
            sublabel="DrewStack activations"
          />
        </Grid>
        <Grid size={{ xs: 6, sm: 3 }}>
          <StatCard
            icon={CalendarToday}
            label="Expires"
            value={expirationDisplay}
            sublabel={expirationSublabel}
          />
        </Grid>
        <Grid size={{ xs: 6, sm: 3 }}>
          <StatCard
            icon={Group}
            label="User limit"
            value={license?.userLimit ?? planDetails?.userLimit}
            sublabel="per plan"
          />
        </Grid>
        <Grid size={{ xs: 6, sm: 3 }}>
          <StatCard
            icon={Language}
            label="Platform"
            value={platformDisplay}
          />
        </Grid>
      </Grid>

      <Grid container spacing={2} alignItems="stretch">
        <Grid size={{ xs: 12, lg: 5 }}>
          <SectionCard title="Subscription">
            <Grid container spacing={2.5}>
              <Grid size={{ xs: 12, sm: 6 }}>
                <DetailItem
                  label="Owner email"
                  value={license?.ownerEmail}
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <DetailItem label="Billing cycle" value={billingCycle} />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <DetailItem label="Price" value={priceDisplay} />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <DetailItem
                  label="Subscribed"
                  value={
                    license?.subscribedAt
                      ? new Date(license.subscribedAt).toLocaleDateString()
                      : null
                  }
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <DetailItem label="Expires" value={expirationDisplay} />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <DetailItem
                  label="Your seat"
                  value={
                    license?.matchedSeatEmail
                      ? `${license.matchedSeatEmail}${
                        license.seatDeviceLimit != null
                          ? ` · ${license.seatDeviceLimit} device(s)`
                          : ''
                      }`
                      : null
                  }
                />
              </Grid>
              <Grid size={{ xs: 12, sm: 6 }}>
                <DetailItem
                  label="Source"
                  value={license?.source === 'live' ? 'Live check' : 'Webhook'}
                />
              </Grid>
            </Grid>
          </SectionCard>
        </Grid>

        <Grid size={{ xs: 12, lg: 7 }}>
          <SectionCard title="Plan features">
            <Grid container spacing={3}>
              {planDetails?.inclusions?.length > 0 && (
                <Grid size={{ xs: 12, md: limitations.length > 0 ? 6 : 12 }}>
                  <Typography
                    variant="caption"
                    color="text.secondary"
                    fontWeight={600}
                    sx={{ display: 'block', mb: 1.25, textTransform: 'uppercase', letterSpacing: 0.4 }}
                  >
                    Inclusions
                  </Typography>
                  <Stack spacing={1}>
                    {planDetails.inclusions.map((item) => (
                      <Stack key={item} direction="row" spacing={1} alignItems="center">
                        <CheckCircle sx={{ fontSize: 18, color: 'success.main', flexShrink: 0 }} />
                        <Typography variant="body2">{item}</Typography>
                      </Stack>
                    ))}
                  </Stack>
                </Grid>
              )}

              {limitations.length > 0 && (
                <Grid size={{ xs: 12, md: planDetails?.inclusions?.length > 0 ? 6 : 12 }}>
                  <Typography
                    variant="caption"
                    color="text.secondary"
                    fontWeight={600}
                    sx={{ display: 'block', mb: 1.25, textTransform: 'uppercase', letterSpacing: 0.4 }}
                  >
                    Limitations
                  </Typography>
                  <Stack spacing={1.5}>
                    {limitations.map((item) => (
                      <Stack key={item.name} direction="row" spacing={1} alignItems="flex-start">
                        <RemoveCircleOutline
                          sx={{ fontSize: 18, color: 'text.secondary', mt: 0.15, flexShrink: 0 }}
                        />
                        <Box>
                          <Typography variant="body2" fontWeight={600}>
                            {item.name}
                          </Typography>
                          <Typography variant="body2" color="text.secondary">
                            {formatLimitationValue(item)}
                          </Typography>
                        </Box>
                      </Stack>
                    ))}
                  </Stack>
                </Grid>
              )}

              {!planDetails?.inclusions?.length && !limitations.length && (
                <Grid size={{ xs: 12 }}>
                  <Typography variant="body2" color="text.secondary">
                    No plan inclusions or limitations listed.
                  </Typography>
                </Grid>
              )}
            </Grid>
          </SectionCard>
        </Grid>
      </Grid>

      {Array.isArray(license?.seatEmails) && license.seatEmails.length > 0 ? (
        <SectionCard title="Seat emails">
          <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
            Authorized emails. Activated devices for an email = login slots for that email.
            {license.userLimit != null
              ? ` Allocated ${license.devicesAllocated ?? '—'} / ${license.userLimit} plan devices.`
              : ''}
          </Typography>
          <Stack spacing={1}>
            {license.seatEmails.map((seat) => {
              const seatEmail = getSeatEmail(seat);
              const deviceLimit = getSeatDeviceLimit(seat);
              const used = getSeatActivationCount(seat, license);
              const displayName = typeof seat === 'object' ? String(seat?.displayName || '').trim() : '';
              const isMine = seatEmail
                === String(license?.matchedSeatEmail || '').trim().toLowerCase();
              return (
                <Stack
                  key={seatEmail}
                  direction="row"
                  justifyContent="space-between"
                  alignItems="center"
                  spacing={1}
                >
                  <Box sx={{ minWidth: 0 }}>
                    <Typography variant="body2" fontWeight={isMine ? 700 : 500} sx={{ wordBreak: 'break-all' }}>
                      {seatEmail}
                      {isMine ? ' (you)' : ''}
                    </Typography>
                    {displayName ? (
                      <Typography variant="caption" color="text.secondary">
                        {displayName}
                      </Typography>
                    ) : null}
                  </Box>
                  <Chip
                    size="small"
                    color={used >= deviceLimit ? 'warning' : 'default'}
                    variant="outlined"
                    label={`${used} / ${deviceLimit} login${deviceLimit === 1 ? '' : 's'}`}
                  />
                </Stack>
              );
            })}
          </Stack>
        </SectionCard>
      ) : null}

      <SectionCard title="Device activation QR">
        <LicenseActivateQr enabled={isSubscriptionActive} />
      </SectionCard>

      {platforms.length > 0 && (
        <SectionCard title="Platforms">
          <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
            {platforms.map((platform) => (
              platform.url ? (
                <Chip
                  key={platform.name}
                  label={platform.name}
                  component="a"
                  href={platform.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  clickable
                  icon={<OpenInNew sx={{ fontSize: '16px !important' }} />}
                  variant="outlined"
                />
              ) : (
                <Chip
                  key={platform.name}
                  label={platform.name}
                  variant="outlined"
                />
              )
            ))}
          </Stack>
        </SectionCard>
      )}

      {Array.isArray(license?.activations) && license.activations.length > 0 ? (
        <SectionCard title="Activated desktops">
          <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
            Devices from DrewStack QR / Activator (no hardware fingerprints). Online means a heartbeat within about 2 minutes.
          </Typography>
          <Stack spacing={1.25}>
            {license.activations.map((device) => (
              <Stack
                key={device.id || device.desktopName}
                direction="row"
                justifyContent="space-between"
                alignItems="center"
                spacing={1}
              >
                <Box sx={{ minWidth: 0 }}>
                  <Typography variant="body2" fontWeight={600} noWrap>
                    {device.desktopName || device.id || 'Device'}
                  </Typography>
                  {device.email ? (
                    <Typography variant="caption" color="text.secondary" noWrap>
                      {device.email}
                    </Typography>
                  ) : null}
                </Box>
                <Chip
                  size="small"
                  label={device.online ? 'Online' : 'Offline'}
                  color={device.online ? 'success' : 'default'}
                  variant={device.online ? 'filled' : 'outlined'}
                />
              </Stack>
            ))}
          </Stack>
        </SectionCard>
      ) : null}

      {license?.note && (
        <Typography
          variant="body2"
          color="text.secondary"
          sx={{
            p: 2,
            borderRadius: 2,
            border: '1px solid',
            borderColor: 'divider',
            bgcolor: 'background.paper',
          }}
        >
          {license.note}
        </Typography>
      )}
    </Stack>
  );
}

export default LicenseDetails;
