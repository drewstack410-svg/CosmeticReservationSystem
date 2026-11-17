import { useEffect, useMemo, useState } from 'react';
import PropTypes from 'prop-types';
import {
  Avatar,
  Box,
  Button,
  Chip,
  CircularProgress,
  Divider,
  Grid,
  Paper,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import {
  Cake,
  ChatBubbleOutline,
  Email,
  Healing,
  History,
  Home,
  LocalHospital,
  Notes,
  Person,
  Phone,
  Wc,
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import { formatUserName } from '../../api/users';
import {
  formatAddressLocation,
  formatAddressSummary,
  resolveCustomerAddresses,
} from '../../utils/addresses';
import {
  appointmentPaymentStatusLabel,
  formatAppointmentAmount,
} from '../../utils/appointments';
import { appointmentStatusLabel } from '../../utils/appointmentStatus';
import { SIGNUP_GENDERS } from '../../utils/validation';
import { palette } from '../../theme/colors';

const paperSx = {
  borderColor: palette.border,
  bgcolor: palette.paper,
  borderRadius: 2,
};

function formatDisplayDate(value) {
  if (!value) return '';

  let date;
  if (typeof value === 'string' || typeof value === 'number') {
    date = new Date(value);
  } else if (typeof value?.toDate === 'function') {
    date = value.toDate();
  } else if (value?._seconds != null) {
    date = new Date(value._seconds * 1000);
  } else {
    date = new Date(value);
  }

  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

function getGenderLabel(value) {
  if (!value) return '';
  return SIGNUP_GENDERS.find((option) => option.value === value)?.label || value;
}

function SectionTitle({ icon: Icon, title, count }) {
  return (
    <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1.5 }}>
      {Icon ? <Icon sx={{ fontSize: 18, color: 'text.secondary' }} /> : null}
      <Typography
        variant="caption"
        color="text.secondary"
        fontWeight={700}
        sx={{ textTransform: 'uppercase', letterSpacing: 0.4 }}
      >
        {title}
      </Typography>
      {count != null && <Chip label={count} size="small" variant="outlined" />}
    </Stack>
  );
}

SectionTitle.propTypes = {
  icon: PropTypes.elementType,
  title: PropTypes.string.isRequired,
  count: PropTypes.number,
};

function DetailField({ icon: Icon, label, value }) {
  if (!value) return null;

  return (
    <Stack direction="row" spacing={1.25} alignItems="flex-start">
      <Icon sx={{ fontSize: 18, color: 'text.secondary', mt: 0.2 }} />
      <Box sx={{ minWidth: 0 }}>
        <Typography variant="caption" color="text.secondary" display="block">
          {label}
        </Typography>
        <Typography variant="body2" fontWeight={600} sx={{ whiteSpace: 'pre-wrap' }}>
          {value}
        </Typography>
      </Box>
    </Stack>
  );
}

DetailField.propTypes = {
  icon: PropTypes.elementType.isRequired,
  label: PropTypes.string.isRequired,
  value: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
};

function RemarksEditor({
  title,
  value,
  canEdit,
  saving,
  emptyLabel,
  onSave,
}) {
  const [draft, setDraft] = useState(value || '');
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    setDraft(value || '');
    setDirty(false);
  }, [value]);

  if (!canEdit) {
    return (
      <Box>
        <Typography
          variant="caption"
          color="text.secondary"
          fontWeight={700}
          sx={{ display: 'block', mb: 1, textTransform: 'uppercase', letterSpacing: 0.4 }}
        >
          {title}
        </Typography>
        <Typography variant="body2" color={value ? 'text.primary' : 'text.secondary'} sx={{ whiteSpace: 'pre-wrap' }}>
          {value || emptyLabel}
        </Typography>
      </Box>
    );
  }

  return (
    <Box>
      <Typography
        variant="caption"
        color="text.secondary"
        fontWeight={700}
        sx={{ display: 'block', mb: 1, textTransform: 'uppercase', letterSpacing: 0.4 }}
      >
        {title}
      </Typography>
      <TextField
        value={draft}
        onChange={(event) => {
          setDraft(event.target.value);
          setDirty(true);
        }}
        multiline
        minRows={3}
        fullWidth
        size="small"
        placeholder={emptyLabel}
        disabled={saving}
      />
      <Stack direction="row" justifyContent="flex-end" sx={{ mt: 1 }}>
        <Button
          size="small"
          variant="contained"
          disabled={saving || !dirty}
          onClick={() => onSave?.(draft.trim())}
        >
          {saving ? 'Saving…' : 'Save'}
        </Button>
      </Stack>
    </Box>
  );
}

RemarksEditor.propTypes = {
  title: PropTypes.string.isRequired,
  value: PropTypes.string,
  canEdit: PropTypes.bool,
  saving: PropTypes.bool,
  emptyLabel: PropTypes.string,
  onSave: PropTypes.func,
};

function sortVisits(appointments) {
  return [...appointments].sort((a, b) => {
    const aKey = `${a?.date || ''} ${a?.timeSlot || ''}`;
    const bKey = `${b?.date || ''} ${b?.timeSlot || ''}`;
    return bKey.localeCompare(aKey);
  });
}

function CustomerDetailPanel({
  customer,
  showMessageAction = false,
  appointments = [],
  appointmentsLoading = false,
  canEditClientRemarks = false,
  canEditDoctorRemarks = false,
  remarksSaving = false,
  onSaveClientRemarks,
  onSaveDoctorRemarks,
}) {
  const navigate = useNavigate();

  const addresses = useMemo(
    () => (customer ? resolveCustomerAddresses(customer) : []),
    [customer],
  );
  const visits = useMemo(() => sortVisits(appointments), [appointments]);

  const healthAnswers = useMemo(() => {
    const answers = customer?.healthQuestionnaire?.answers;
    return Array.isArray(answers) ? answers : [];
  }, [customer]);

  const hasHealthSummary = Boolean(
    customer?.allergies
    || customer?.medications
    || customer?.medicalHistory
    || (Array.isArray(customer?.healthAttachments) && customer.healthAttachments.length > 0)
    || healthAnswers.length > 0,
  );

  if (!customer) {
    return (
      <Paper
        variant="outlined"
        elevation={0}
        sx={{
          ...paperSx,
          flex: 1,
          minHeight: 320,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          p: 4,
        }}
      >
        <Typography variant="body2" color="text.secondary" textAlign="center">
          Select a client to view their profile, health info, and visit history.
        </Typography>
      </Paper>
    );
  }

  const name = formatUserName(customer);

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
          justifyContent="space-between"
        >
          <Stack direction="row" spacing={2} alignItems="center" sx={{ minWidth: 0, flex: 1 }}>
            <Avatar
              src={customer.photoURL || undefined}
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
                <Chip label="Client" size="small" color="primary" variant="outlined" />
                {customer.isVip ? (
                  <Chip label="VIP · ₱100 off" size="small" color="warning" />
                ) : (
                  <Chip label="Non-VIP" size="small" variant="outlined" />
                )}
              </Stack>
              <Typography variant="body2" color="text.secondary" noWrap>
                {customer.email || '—'}
              </Typography>
            </Box>
          </Stack>
          {showMessageAction && customer.id && (
            <Button
              variant="outlined"
              startIcon={<ChatBubbleOutline />}
              onClick={() => navigate(`/dashboard/messages?customerId=${customer.id}`)}
              sx={{ alignSelf: { xs: 'flex-start', sm: 'center' } }}
            >
              Message
            </Button>
          )}
        </Stack>
      </Box>

      <Box sx={{ p: { xs: 2, sm: 2.5 }, flex: 1 }}>
        <Grid container spacing={3} alignItems="flex-start">
          <Grid size={{ xs: 12, md: 8 }}>
            <SectionTitle icon={Home} title="Addresses" count={addresses.length} />
            {addresses.length === 0 ? (
              <Paper
                variant="outlined"
                sx={{ p: 2, borderColor: palette.border, bgcolor: palette.backgroundAlt }}
              >
                <Typography variant="body2" color="text.secondary">
                  No saved addresses for this client.
                </Typography>
              </Paper>
            ) : (
              <Stack spacing={1.5}>
                {addresses.map((address) => (
                  <Paper
                    key={address.id || formatAddressSummary(address)}
                    variant="outlined"
                    sx={{ p: 2, borderColor: palette.border, bgcolor: palette.backgroundAlt }}
                  >
                    <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1 }}>
                      <Typography variant="body2" fontWeight={700}>
                        {address.contactFullName || 'Address'}
                      </Typography>
                      {address.isDefault && (
                        <Chip label="Default" size="small" color="primary" />
                      )}
                    </Stack>
                    <Stack spacing={0.75}>
                      {address.phone && (
                        <Stack direction="row" spacing={1} alignItems="center">
                          <Phone sx={{ fontSize: 16, color: 'text.secondary' }} />
                          <Typography variant="body2">{address.phone}</Typography>
                        </Stack>
                      )}
                      <Typography variant="body2" color="text.secondary">
                        {formatAddressLocation(address) || address.formattedAddress || '—'}
                      </Typography>
                      {address.formattedAddress
                        && address.formattedAddress !== formatAddressLocation(address) && (
                        <Typography variant="caption" color="text.secondary">
                          {address.formattedAddress}
                        </Typography>
                      )}
                    </Stack>
                  </Paper>
                ))}
              </Stack>
            )}

            <Box sx={{ mt: 3 }}>
              <SectionTitle icon={Healing} title="Health information" />
              {hasHealthSummary ? (
                <Paper
                  variant="outlined"
                  sx={{ p: 2, borderColor: palette.border, bgcolor: palette.backgroundAlt }}
                >
                  <Stack spacing={1.75}>
                    <DetailField icon={LocalHospital} label="Allergies" value={customer.allergies} />
                    <DetailField icon={LocalHospital} label="Medications" value={customer.medications} />
                    <DetailField icon={Notes} label="Medical history" value={customer.medicalHistory} />
                    {Array.isArray(customer.healthAttachments)
                      && customer.healthAttachments.map((item) => (
                        <DetailField
                          key={item.id || item.url}
                          icon={Notes}
                          label={item.name || 'Attachment'}
                          value={item.url}
                        />
                      ))}
                    {healthAnswers.length > 0 && (
                      <>
                        <Divider />
                        <Typography variant="caption" color="text.secondary" fontWeight={700}>
                          Health questionnaire
                          {customer.healthQuestionnaire?.completedAt
                            ? ` · ${formatDisplayDate(customer.healthQuestionnaire.completedAt)}`
                            : ''}
                        </Typography>
                        {healthAnswers.map((answer, index) => (
                          <Box key={answer.id || answer.label || index}>
                            <Typography variant="caption" color="text.secondary" display="block">
                              {answer.label || `Question ${index + 1}`}
                            </Typography>
                            <Typography variant="body2" fontWeight={600}>
                              {[answer.answer, answer.details].filter(Boolean).join(' — ') || '—'}
                            </Typography>
                          </Box>
                        ))}
                      </>
                    )}
                  </Stack>
                </Paper>
              ) : (
                <Paper
                  variant="outlined"
                  sx={{ p: 2, borderColor: palette.border, bgcolor: palette.backgroundAlt }}
                >
                  <Typography variant="body2" color="text.secondary">
                    No health information on file yet.
                  </Typography>
                </Paper>
              )}
            </Box>

            <Box sx={{ mt: 3 }}>
              <SectionTitle icon={Notes} title="Remarks" />
              <Paper
                variant="outlined"
                sx={{ p: 2, borderColor: palette.border, bgcolor: palette.backgroundAlt }}
              >
                <Stack spacing={2.5}>
                  <RemarksEditor
                    title="Client remarks"
                    value={customer.clientRemarks || ''}
                    canEdit={canEditClientRemarks}
                    saving={remarksSaving}
                    emptyLabel="No client remarks yet."
                    onSave={onSaveClientRemarks}
                  />
                  <Divider />
                  <RemarksEditor
                    title="Doctor remarks"
                    value={customer.doctorRemarks || ''}
                    canEdit={canEditDoctorRemarks}
                    saving={remarksSaving}
                    emptyLabel="No doctor remarks yet."
                    onSave={onSaveDoctorRemarks}
                  />
                </Stack>
              </Paper>
            </Box>

            <Box sx={{ mt: 3 }}>
              <SectionTitle icon={History} title="Transaction history" count={visits.length} />
              {appointmentsLoading ? (
                <Stack alignItems="center" sx={{ py: 3 }}>
                  <CircularProgress size={28} />
                </Stack>
              ) : visits.length === 0 ? (
                <Paper
                  variant="outlined"
                  sx={{ p: 2, borderColor: palette.border, bgcolor: palette.backgroundAlt }}
                >
                  <Typography variant="body2" color="text.secondary">
                    No visits or payments recorded for this client.
                  </Typography>
                </Paper>
              ) : (
                <Stack spacing={1.25}>
                  {visits.map((visit) => {
                    const id = visit.id;
                    const receiptTotal = formatAppointmentAmount(
                      visit.totalAmount ?? visit.amountCollected,
                    );
                    return (
                      <Paper
                        key={id || `${visit.date}-${visit.timeSlot}-${visit.service}`}
                        variant="outlined"
                        sx={{
                          p: 1.75,
                          borderColor: palette.border,
                          bgcolor: palette.backgroundAlt,
                          cursor: id ? 'pointer' : 'default',
                          '&:hover': id ? { borderColor: 'primary.main' } : undefined,
                        }}
                        onClick={() => {
                          if (id) navigate(`/dashboard/appointments/${id}`);
                        }}
                      >
                        <Stack
                          direction={{ xs: 'column', sm: 'row' }}
                          spacing={1}
                          justifyContent="space-between"
                          alignItems={{ sm: 'center' }}
                        >
                          <Box sx={{ minWidth: 0 }}>
                            <Typography variant="body2" fontWeight={700} noWrap>
                              {visit.service || 'Procedure'}
                            </Typography>
                            <Typography variant="caption" color="text.secondary">
                              {[visit.date, visit.timeSlot].filter(Boolean).join(' · ')}
                              {visit.doctor ? ` · ${visit.doctor}` : ''}
                            </Typography>
                          </Box>
                          <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap">
                            <Chip
                              size="small"
                              label={appointmentStatusLabel(visit)}
                              variant="outlined"
                            />
                            <Chip
                              size="small"
                              label={appointmentPaymentStatusLabel(visit.paymentStatus)}
                              color={
                                String(visit.paymentStatus || '').toLowerCase() === 'paid'
                                  ? 'success'
                                  : 'warning'
                              }
                            />
                            <Typography variant="body2" fontWeight={700}>
                              {receiptTotal}
                            </Typography>
                          </Stack>
                        </Stack>
                        {visit.reviewComment ? (
                          <Typography
                            variant="caption"
                            color="text.secondary"
                            sx={{ display: 'block', mt: 1 }}
                          >
                            Client note: {visit.reviewComment}
                          </Typography>
                        ) : null}
                      </Paper>
                    );
                  })}
                </Stack>
              )}
            </Box>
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
                <DetailField icon={Person} label="First name" value={customer.firstName} />
                <DetailField icon={Person} label="Middle name" value={customer.middleName} />
                <DetailField icon={Person} label="Last name" value={customer.lastName} />
                <DetailField icon={Wc} label="Sex" value={getGenderLabel(customer.gender)} />
                <DetailField icon={Cake} label="Birth date" value={formatDisplayDate(customer.birthDate)} />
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
                <DetailField icon={Email} label="Email" value={customer.email} />
                <DetailField
                  icon={Person}
                  label="Joined"
                  value={formatDisplayDate(customer.createdAt)}
                />
                <DetailField
                  icon={Person}
                  label="Last updated"
                  value={formatDisplayDate(customer.updatedAt)}
                />
              </Stack>
            </Paper>
          </Grid>
        </Grid>
      </Box>
    </Paper>
  );
}

CustomerDetailPanel.propTypes = {
  customer: PropTypes.object,
  showMessageAction: PropTypes.bool,
  appointments: PropTypes.arrayOf(PropTypes.object),
  appointmentsLoading: PropTypes.bool,
  canEditClientRemarks: PropTypes.bool,
  canEditDoctorRemarks: PropTypes.bool,
  remarksSaving: PropTypes.bool,
  onSaveClientRemarks: PropTypes.func,
  onSaveDoctorRemarks: PropTypes.func,
};

export default CustomerDetailPanel;
