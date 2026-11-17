import PropTypes from 'prop-types';
import {
  Avatar,
  Box,
  Chip,
  Divider,
  Grid,
  Paper,
  Stack,
  Typography,
} from '@mui/material';
import {
  Badge,
  CheckCircle,
  Email,
  EventNote,
  Home,
  Language,
  Lock,
  MedicalServices,
  Person,
  RemoveCircleOutline,
  ChatBubbleOutline,
} from '@mui/icons-material';
import {
  ROLE_PERMISSIONS,
  formatRoleLabel,
  getEffectivePermissions,
  isSystemRole,
} from '../../api/roles';
import {
  formatUserName,
  formatDoctorSpecialtiesLabel,
  isDoctorRole,
  isUserArchived,
} from '../../api/users';
import { getCustomerTimestamp } from '../../utils/customers';
import { palette } from '../../theme/colors';

const paperSx = {
  borderColor: palette.border,
  bgcolor: palette.paper,
  borderRadius: 2,
};

const PERMISSION_ICONS = {
  user: Person,
  services: MedicalServices,
  appointments: EventNote,
  messages: ChatBubbleOutline,
};

function formatDisplayDate(value) {
  if (!value) return '';
  const timestamp = getCustomerTimestamp(value);
  if (!timestamp) return '';
  return new Date(timestamp).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

function DetailField({ icon: Icon, label, value }) {
  if (value === undefined || value === null || value === '') return null;

  return (
    <Stack direction="row" spacing={1.25} alignItems="flex-start">
      <Icon sx={{ fontSize: 18, color: 'text.secondary', mt: 0.2 }} />
      <Box sx={{ minWidth: 0 }}>
        <Typography variant="caption" color="text.secondary" display="block">
          {label}
        </Typography>
        <Typography variant="body2" fontWeight={600}>
          {value}
        </Typography>
      </Box>
    </Stack>
  );
}

function StaffDetailPanel({
  staff,
  role,
  roleLabel,
}) {
  if (!staff) return null;

  const name = formatUserName(staff);
  const effectivePermissions = getEffectivePermissions(role);
  const displayRoleLabel = role ? formatRoleLabel(role) : roleLabel;
  const doctorSpecialty = isDoctorRole(staff.role) ? formatDoctorSpecialtiesLabel(staff) : '';
  const archived = isUserArchived(staff);

  return (
    <Paper
      variant="outlined"
      elevation={0}
      sx={{
        ...paperSx,
        flex: 1,
        minWidth: 0,
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      <Box
        sx={{
          p: { xs: 2, sm: 2.5 },
          borderBottom: `1px solid ${palette.border}`,
          background: palette.backgroundAlt,
        }}
      >
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          spacing={2}
          alignItems={{ sm: 'center' }}
        >
          <Stack direction="row" spacing={2} alignItems="center" sx={{ minWidth: 0 }}>
            <Avatar
              src={staff.photoURL || undefined}
              sx={{
                width: 64,
                height: 64,
                bgcolor: palette.navHover,
                color: 'primary.main',
                fontSize: '1.25rem',
                fontWeight: 700,
              }}
            >
              {name.charAt(0).toUpperCase() || '?'}
            </Avatar>
            <Box sx={{ minWidth: 0 }}>
              <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" sx={{ mb: 0.5 }}>
                <Typography variant="h6" fontWeight={700} noWrap>
                  {name}
                </Typography>
                <Chip
                  label={displayRoleLabel}
                  size="small"
                  color={staff.role === 'admin' ? 'primary' : 'default'}
                  sx={{ textTransform: 'capitalize' }}
                />
                {archived && (
                  <Chip
                    label="Archived"
                    size="small"
                    color="warning"
                    variant="outlined"
                  />
                )}
              </Stack>
              <Typography variant="body2" color="text.secondary" noWrap>
                {staff.email || '—'}
              </Typography>
            </Box>
          </Stack>
        </Stack>
      </Box>

      <Box sx={{ p: { xs: 2, sm: 2.5 }, flex: 1 }}>
        <Grid container spacing={3} alignItems="flex-start">
          <Grid size={{ xs: 12, md: 8 }}>
            <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1.5 }}>
              <Lock sx={{ fontSize: 18, color: 'text.secondary' }} />
              <Typography
                variant="caption"
                color="text.secondary"
                fontWeight={700}
                sx={{ textTransform: 'uppercase', letterSpacing: 0.4 }}
              >
                Access
              </Typography>
            </Stack>

            <Paper
              variant="outlined"
              sx={{ borderColor: palette.border, bgcolor: palette.backgroundAlt, overflow: 'hidden' }}
            >
              <Box sx={{ px: 2.5, py: 2, borderBottom: `1px solid ${palette.border}` }}>
                <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" sx={{ mb: 0.5 }}>
                  <Typography variant="subtitle1" fontWeight={700}>
                    {displayRoleLabel}
                  </Typography>
                  {role && isSystemRole(role) && (
                    <Chip label="System role" size="small" variant="outlined" sx={{ borderColor: palette.border }} />
                  )}
                </Stack>
                <Typography variant="body2" color="text.secondary">
                  Sidebar menus this member can open through their assigned role. Home is always available.
                </Typography>
              </Box>

              <Stack divider={<Divider />}>
                {ROLE_PERMISSIONS.map((permission) => {
                  const Icon = PERMISSION_ICONS[permission.key] || Lock;
                  const enabled = effectivePermissions.has(permission.key);

                  return (
                    <Stack
                      key={permission.key}
                      direction="row"
                      spacing={2}
                      alignItems="center"
                      sx={{ px: 2.5, py: 2 }}
                    >
                      <Avatar
                        variant="rounded"
                        sx={{
                          width: 40,
                          height: 40,
                          bgcolor: palette.paper,
                          color: enabled ? 'primary.main' : 'text.disabled',
                          borderRadius: 2,
                          border: `1px solid ${palette.border}`,
                        }}
                      >
                        <Icon sx={{ fontSize: 22 }} />
                      </Avatar>
                      <Box sx={{ flex: 1, minWidth: 0 }}>
                        <Typography
                          variant="subtitle2"
                          fontWeight={700}
                          color={enabled ? 'primary.main' : 'text.secondary'}
                          lineHeight={1.3}
                        >
                          {permission.label}
                        </Typography>
                        <Typography variant="body2" color="text.secondary">
                          {permission.description}
                        </Typography>
                      </Box>
                      <Chip
                        icon={enabled
                          ? <CheckCircle sx={{ fontSize: '16px !important' }} />
                          : <RemoveCircleOutline sx={{ fontSize: '16px !important' }} />}
                        label={enabled ? 'Allowed' : 'Not allowed'}
                        size="small"
                        color={enabled ? 'success' : 'default'}
                        variant={enabled ? 'filled' : 'outlined'}
                      />
                    </Stack>
                  );
                })}

                <Stack
                  direction="row"
                  spacing={2}
                  alignItems="center"
                  sx={{ px: 2.5, py: 2, bgcolor: palette.paper }}
                >
                  <Avatar
                    variant="rounded"
                    sx={{
                      width: 40,
                      height: 40,
                      bgcolor: palette.navHover,
                      color: 'primary.main',
                      borderRadius: 2,
                    }}
                  >
                    <Home sx={{ fontSize: 22 }} />
                  </Avatar>
                  <Box sx={{ flex: 1, minWidth: 0 }}>
                    <Typography variant="subtitle2" fontWeight={700} color="primary.main">
                      Home
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Dashboard home — always available to every member role
                    </Typography>
                  </Box>
                  <Chip
                    icon={<CheckCircle sx={{ fontSize: '16px !important' }} />}
                    label="Allowed"
                    size="small"
                    color="success"
                  />
                </Stack>
              </Stack>
            </Paper>
          </Grid>

          <Grid size={{ xs: 12, md: 4 }}>
            <Paper
              variant="outlined"
              sx={{
                p: 2.5,
                borderColor: palette.border,
                bgcolor: palette.paper,
                height: '100%',
              }}
            >
              <Typography
                variant="caption"
                color="text.secondary"
                fontWeight={700}
                sx={{ display: 'block', mb: 1.5, textTransform: 'uppercase', letterSpacing: 0.4 }}
              >
                Personal details
              </Typography>
              <Stack spacing={1.75}>
                <DetailField icon={Person} label="First name" value={staff.firstName} />
                <DetailField icon={Person} label="Middle name" value={staff.middleName} />
                <DetailField icon={Person} label="Last name" value={staff.lastName} />
              </Stack>

              <Divider sx={{ my: 2.5 }} />

              <Typography
                variant="caption"
                color="text.secondary"
                fontWeight={700}
                sx={{ display: 'block', mb: 1.5, textTransform: 'uppercase', letterSpacing: 0.4 }}
              >
                Account
              </Typography>
              <Stack spacing={1.75}>
                <DetailField icon={Email} label="Email" value={staff.email} />
                <DetailField icon={Badge} label="Role" value={displayRoleLabel} />
                <DetailField icon={Badge} label="Specialties" value={doctorSpecialty} />
                <DetailField icon={Person} label="Joined" value={formatDisplayDate(staff.createdAt)} />
                <DetailField icon={Person} label="Last updated" value={formatDisplayDate(staff.updatedAt)} />
                {archived && (
                  <DetailField icon={Person} label="Archived" value={formatDisplayDate(staff.archivedAt) || 'Yes'} />
                )}
              </Stack>

              {(staff.showOnLandingPage || staff.landingDescription) && (
                <>
                  <Divider sx={{ my: 2.5 }} />
                  <Typography
                    variant="caption"
                    color="text.secondary"
                    fontWeight={700}
                    sx={{ display: 'block', mb: 1.5, textTransform: 'uppercase', letterSpacing: 0.4 }}
                  >
                    Landing page
                  </Typography>
                  <Stack spacing={1.75}>
                    <DetailField
                      icon={Language}
                      label="Show on landing page"
                      value={staff.showOnLandingPage ? 'Yes' : 'No'}
                    />
                    <DetailField
                      icon={Language}
                      label="Landing description"
                      value={staff.landingDescription}
                    />
                  </Stack>
                </>
              )}
            </Paper>
          </Grid>
        </Grid>
      </Box>
    </Paper>
  );
}

StaffDetailPanel.propTypes = {
  staff: PropTypes.object,
  role: PropTypes.object,
  roleLabel: PropTypes.string.isRequired,
};

export default StaffDetailPanel;
