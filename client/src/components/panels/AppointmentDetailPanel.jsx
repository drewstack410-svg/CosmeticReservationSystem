import { useEffect, useMemo, useState } from 'react';
import PropTypes from 'prop-types';
import {
  Alert,
  Avatar,
  Box,
  Button,
  Chip,
  Grid,
  MenuItem,
  Paper,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import {
  BadgeOutlined,
  CalendarTodayOutlined,
  EmailOutlined,
  EventNote,
  InfoOutlined,
  MedicalServicesOutlined,
  NotesOutlined,
  PaymentsOutlined,
  PersonOutline,
  PhoneOutlined,
  ScheduleOutlined,
  TagOutlined,
  WorkspacePremiumOutlined,
} from '@mui/icons-material';
import { fetchBookedSlots } from '../../api/appointments';
import { fetchDoctors, formatDoctorSpecialtiesLabel } from '../../api/users';
import { palette } from '../../theme/colors';
import {
  appointmentClientTypeLabel,
  appointmentPaymentLabel,
  appointmentPaymentStatusLabel,
  appointmentTimingLabel,
  appointmentReceipt,
  appointmentTransactionTypeLabel,
  formatAppointmentAmount,
  formatBookingNumber,
  isAppointmentVip,
  isWalkInAppointment,
} from '../../utils/appointments';
import { appointmentDiscountTag } from '../../utils/appointmentDiscount';
import {
  APPOINTMENT_STATUSES,
  appointmentStatusColor,
  appointmentStatusLabel,
  appointmentStatusMeta,
  normalizeAppointmentStatus,
} from '../../utils/appointmentStatus';
import { isSlotBookable } from '../../utils/doctorAvailability';
import {
  doctorMatchesServices,
  doctorOptionKey,
  resolveAppointmentServices,
} from '../../utils/doctorServiceMatch';

const paperSx = {
  borderColor: palette.border,
  bgcolor: palette.paper,
  borderRadius: 2,
};

function SectionCard({ title, icon: Icon, children }) {
  return (
    <Paper
      variant="outlined"
      sx={{
        p: 2.5,
        height: '100%',
        borderColor: palette.border,
        bgcolor: palette.paper,
      }}
    >
      <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 2 }}>
        <Icon sx={{ fontSize: 18, color: palette.primary }} />
        <Typography
          variant="caption"
          color="text.secondary"
          fontWeight={700}
          sx={{ textTransform: 'uppercase', letterSpacing: 0.4 }}
        >
          {title}
        </Typography>
      </Stack>
      <Stack spacing={1.75}>
        {children}
      </Stack>
    </Paper>
  );
}

SectionCard.propTypes = {
  title: PropTypes.string.isRequired,
  icon: PropTypes.elementType.isRequired,
  children: PropTypes.node.isRequired,
};

function DetailField({ icon: Icon, label, value }) {
  return (
    <Stack direction="row" spacing={1.25} alignItems="flex-start">
      <Icon sx={{ fontSize: 18, color: 'text.secondary', mt: 0.2 }} />
      <Box sx={{ minWidth: 0 }}>
        <Typography variant="caption" color="text.secondary" display="block">
          {label}
        </Typography>
        <Typography variant="body2" fontWeight={600}>
          {value || '—'}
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

function AppointmentDetailPanel({
  appointment,
  matchedService,
  services = [],
  clientProfile = null,
  updating,
  canApprove = false,
  onStatusChange,
  onAssignDoctor,
  onSaveAdminRemark,
  onOpenReschedule,
}) {
  const [doctors, setDoctors] = useState([]);
  const [bookedByDoctor, setBookedByDoctor] = useState({});
  const [loadingDoctors, setLoadingDoctors] = useState(false);
  const [doctorDraft, setDoctorDraft] = useState('');
  const [remarkDraft, setRemarkDraft] = useState('');

  const statusValue = normalizeAppointmentStatus(appointment.status, appointment.confirmed);
  const statusMeta = appointmentStatusMeta(appointment);
  const timingLabel = appointmentTimingLabel(appointment);
  const isUpcoming = timingLabel === 'Upcoming';
  const serviceName = appointment.service || 'Appointment';
  const imageUrl = matchedService?.imageUrl || '';
  const specialty = matchedService?.specialty?.trim();
  const description = matchedService?.description?.trim();
  const discountTag = appointmentDiscountTag(appointment);
  const bookingNumber = formatBookingNumber(appointment);
  const clientType = appointmentClientTypeLabel(appointment, clientProfile);
  const clientIsVip = isAppointmentVip(appointment, clientProfile);
  const canQuickCancel = statusValue !== 'cancelled' && statusValue !== 'completed';
  const isWalkIn = isWalkInAppointment(appointment);
  const needsDoctorAssign = canApprove && !isWalkIn && statusValue !== 'cancelled';

  const appointmentServices = useMemo(
    () => resolveAppointmentServices(services, appointment.service),
    [services, appointment.service],
  );

  const availableDoctors = useMemo(() => {
    const matched = doctors.filter((doctor) => doctorMatchesServices(doctor, appointmentServices));
    return matched.filter((doctor) => {
      if (!isSlotBookable(doctor.availability, appointment.date, appointment.timeSlot)) {
        return false;
      }
      const booked = bookedByDoctor[doctor.name] || [];
      const currentName = String(appointment.doctor || '').trim().toLowerCase();
      const isCurrent = String(doctor.name || '').trim().toLowerCase() === currentName;
      if (isCurrent) return true;
      return !booked.includes(String(appointment.timeSlot || '').trim());
    });
  }, [doctors, appointmentServices, appointment.date, appointment.timeSlot, appointment.doctor, bookedByDoctor]);

  useEffect(() => {
    setDoctorDraft(String(appointment.doctor || '').trim());
  }, [appointment.id, appointment.doctor]);

  useEffect(() => {
    setRemarkDraft(String(appointment.adminRemark || ''));
  }, [appointment.id, appointment.adminRemark]);

  useEffect(() => {
    if (!needsDoctorAssign) return undefined;
    let cancelled = false;
    setLoadingDoctors(true);
    fetchDoctors()
      .then((list) => {
        if (!cancelled) setDoctors(Array.isArray(list) ? list : []);
      })
      .catch(() => {
        if (!cancelled) setDoctors([]);
      })
      .finally(() => {
        if (!cancelled) setLoadingDoctors(false);
      });
    return () => {
      cancelled = true;
    };
  }, [needsDoctorAssign, appointment.id]);

  useEffect(() => {
    if (!needsDoctorAssign || !appointment.date || !doctors.length) {
      setBookedByDoctor({});
      return undefined;
    }
    let cancelled = false;
    const matched = doctors.filter((doctor) => doctorMatchesServices(doctor, appointmentServices));
    if (!matched.length) {
      setBookedByDoctor({});
      return undefined;
    }
    Promise.all(
      matched.map(async (doctor) => {
        const slots = await fetchBookedSlots({
          doctor: doctor.name,
          date: appointment.date,
        });
        return [doctor.name, Array.isArray(slots) ? slots : []];
      }),
    )
      .then((entries) => {
        if (!cancelled) setBookedByDoctor(Object.fromEntries(entries));
      })
      .catch(() => {
        if (!cancelled) setBookedByDoctor({});
      });
    return () => {
      cancelled = true;
    };
  }, [needsDoctorAssign, appointment.date, appointment.id, doctors, appointmentServices]);

  return (
    <Paper variant="outlined" elevation={0} sx={{ ...paperSx, overflow: 'hidden' }}>
      <Box
        sx={{
          p: { xs: 2, sm: 2.5 },
          borderBottom: `1px solid ${palette.border}`,
          bgcolor: palette.backgroundAlt,
        }}
      >
        <Grid container spacing={2} alignItems={{ xs: 'stretch', sm: 'center' }}>
          <Grid size={{ xs: 12, md: 8 }}>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2} alignItems={{ sm: 'center' }}>
              {imageUrl ? (
                <Box
                  component="img"
                  src={imageUrl}
                  alt={serviceName}
                  sx={{
                    width: 96,
                    height: 96,
                    objectFit: 'cover',
                    borderRadius: 2,
                    border: `1px solid ${palette.border}`,
                    flexShrink: 0,
                  }}
                />
              ) : (
                <Avatar
                  variant="rounded"
                  sx={{
                    width: 96,
                    height: 96,
                    borderRadius: 2,
                    bgcolor: palette.navHover,
                    color: palette.primary,
                  }}
                >
                  <MedicalServicesOutlined sx={{ fontSize: 36 }} />
                </Avatar>
              )}

              <Box sx={{ minWidth: 0, flex: 1 }}>
                <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" sx={{ mb: 0.75 }}>
                  <Typography variant="h5" fontWeight={700} sx={{ lineHeight: 1.2 }}>
                    {serviceName}
                  </Typography>
                </Stack>

                <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap sx={{ mb: 1 }}>
                  <Chip
                    size="small"
                    label={appointmentStatusLabel(appointment)}
                    color={appointmentStatusColor(appointment)}
                    variant={statusValue === 'pending' ? 'outlined' : 'filled'}
                  />
                  <Chip
                    size="small"
                    label={timingLabel}
                    color={isUpcoming ? 'info' : 'default'}
                    variant="outlined"
                  />
                  <Chip
                    size="small"
                    icon={<WorkspacePremiumOutlined sx={{ fontSize: '16px !important' }} />}
                    label={clientType}
                    color={clientIsVip ? 'warning' : 'default'}
                    variant={clientIsVip ? 'filled' : 'outlined'}
                  />
                  {specialty ? (
                    <Chip size="small" label={specialty} variant="outlined" />
                  ) : null}
                  {discountTag ? (
                    <Chip
                      size="small"
                      label={discountTag.label}
                      color="error"
                      variant="outlined"
                    />
                  ) : null}
                </Stack>

                <Stack spacing={0.35} sx={{ minWidth: 0 }}>
                  <Stack direction="row" spacing={1} alignItems="center">
                    <BadgeOutlined sx={{ fontSize: 16, color: palette.primary }} />
                    <Typography variant="body2" color="text.secondary" noWrap>
                      {appointment.doctor || 'Unassigned'}
                    </Typography>
                  </Stack>
                  <Stack direction="row" spacing={1} alignItems="center">
                    <TagOutlined sx={{ fontSize: 16, color: 'text.secondary' }} />
                    <Typography variant="caption" color="text.secondary" sx={{ fontFamily: 'monospace' }}>
                      Booking {bookingNumber}
                    </Typography>
                  </Stack>
                </Stack>
              </Box>
            </Stack>
          </Grid>

          <Grid size={{ xs: 12, md: 4 }}>
            <Stack
              direction={{ xs: 'column', md: 'column' }}
              spacing={1}
              alignItems={{ xs: 'stretch', md: 'flex-end' }}
              justifyContent={{ xs: 'flex-start', md: 'center' }}
            >
              {canApprove ? (
                <>
                  <TextField
                    select
                    size="small"
                    label="Status"
                    value={statusValue}
                    disabled={updating}
                    onChange={(event) => {
                      const next = event.target.value;
                      if (next === 'reschedule') {
                        onOpenReschedule?.();
                        return;
                      }
                      onStatusChange?.(next);
                    }}
                    sx={{ maxWidth: { md: 260 }, width: '100%' }}
                    helperText={statusMeta.description}
                  >
                    {APPOINTMENT_STATUSES.map((item) => (
                      <MenuItem key={item.value} value={item.value}>{item.label}</MenuItem>
                    ))}
                  </TextField>
                  <Stack
                    direction="row"
                    spacing={1}
                    sx={{ maxWidth: { md: 260 }, width: '100%' }}
                  >
                    <Button
                      fullWidth
                      variant="outlined"
                      color="info"
                      disabled={updating}
                      onClick={() => onOpenReschedule?.()}
                    >
                      Reschedule
                    </Button>
                    <Button
                      fullWidth
                      variant="outlined"
                      color="error"
                      disabled={updating || !canQuickCancel}
                      onClick={() => onStatusChange?.('cancelled')}
                    >
                      Cancellation
                    </Button>
                  </Stack>
                </>
              ) : null}
            </Stack>
          </Grid>
        </Grid>
      </Box>

      <Box sx={{ p: { xs: 2, sm: 2.5 } }}>
        <Grid container spacing={2.5}>
          <Grid size={{ xs: 12, md: 4 }}>
            <SectionCard title="Schedule" icon={CalendarTodayOutlined}>
              <DetailField icon={TagOutlined} label="Booking number" value={bookingNumber} />
              <DetailField icon={CalendarTodayOutlined} label="Date" value={appointment.date} />
              <DetailField icon={ScheduleOutlined} label="Time" value={appointment.timeSlot} />
              <DetailField icon={EventNote} label="Timing" value={timingLabel} />
              <DetailField
                icon={BadgeOutlined}
                label="Assigned doctor"
                value={appointment.doctor || 'Unassigned'}
              />
              {canApprove && statusValue === 'completed' ? (
                <Stack spacing={1} sx={{ pt: 0.5 }}>
                  <TextField
                    label="Admin remark"
                    size="small"
                    multiline
                    minRows={3}
                    value={remarkDraft}
                    disabled={updating}
                    onChange={(event) => setRemarkDraft(event.target.value)}
                    placeholder="Notes for coordinating with the assigned doctor…"
                    helperText="Shown with the assigned doctor for clinic coordination."
                    inputProps={{ maxLength: 1000 }}
                  />
                  <Button
                    variant="contained"
                    size="small"
                    disabled={
                      updating
                      || remarkDraft.trim() === String(appointment.adminRemark || '').trim()
                    }
                    onClick={() => onSaveAdminRemark?.(remarkDraft)}
                  >
                    Save remark
                  </Button>
                </Stack>
              ) : (
                <DetailField
                  icon={NotesOutlined}
                  label="Admin remark"
                  value={
                    appointment.adminRemark
                    || (canApprove ? 'Available when status is Completed' : '—')
                  }
                />
              )}
              {needsDoctorAssign ? (
                <Stack spacing={1} sx={{ pt: 0.5 }}>
                  {!appointment.doctor ? (
                    <Alert severity="info" sx={{ py: 0.5 }}>
                      Assign a specialist whose specialties match this reservation and who is free at this time.
                      The client is notified in the app, by push, and by email when you save.
                    </Alert>
                  ) : null}
                  <TextField
                    select
                    size="small"
                    label="Assign specialist"
                    value={doctorDraft}
                    disabled={updating || loadingDoctors}
                    onChange={(event) => setDoctorDraft(event.target.value)}
                    helperText={
                      loadingDoctors
                        ? 'Loading availability…'
                        : availableDoctors.length === 0
                          ? 'No specialist available for this schedule'
                          : 'Filtered by specialty and availability'
                    }
                  >
                    {availableDoctors.length === 0 ? (
                      <MenuItem value="" disabled>No available specialists</MenuItem>
                    ) : (
                      availableDoctors.map((doctor) => (
                        <MenuItem key={doctorOptionKey(doctor)} value={doctor.name}>
                          {doctor.name}
                          {formatDoctorSpecialtiesLabel(doctor)
                            ? ` · ${formatDoctorSpecialtiesLabel(doctor)}`
                            : ''}
                        </MenuItem>
                      ))
                    )}
                  </TextField>
                  <Button
                    variant="contained"
                    size="small"
                    disabled={
                      updating
                      || loadingDoctors
                      || !doctorDraft
                      || doctorDraft === String(appointment.doctor || '').trim()
                    }
                    onClick={() => onAssignDoctor?.(doctorDraft)}
                  >
                    Save specialist
                  </Button>
                </Stack>
              ) : null}
            </SectionCard>
          </Grid>

          <Grid size={{ xs: 12, md: 4 }}>
            <SectionCard title="Client" icon={PersonOutline}>
              <DetailField icon={PersonOutline} label="Name" value={appointment.name} />
              <DetailField icon={EmailOutlined} label="Email" value={appointment.email} />
              {appointment.phone ? (
                <DetailField icon={PhoneOutlined} label="Phone" value={appointment.phone} />
              ) : null}
              <Stack direction="row" spacing={1.25} alignItems="flex-start">
                <WorkspacePremiumOutlined sx={{ fontSize: 18, color: 'text.secondary', mt: 0.2 }} />
                <Box sx={{ minWidth: 0 }}>
                  <Typography variant="caption" color="text.secondary" display="block">
                    Client type
                  </Typography>
                  <Chip
                    size="small"
                    label={clientType}
                    color={clientIsVip ? 'warning' : 'default'}
                    variant={clientIsVip ? 'filled' : 'outlined'}
                    sx={{ mt: 0.5 }}
                  />
                </Box>
              </Stack>
            </SectionCard>
          </Grid>

          <Grid size={{ xs: 12, md: 4 }}>
            <SectionCard title="Payment" icon={PaymentsOutlined}>
              <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1.25 }}>
                <Typography variant="caption" color="text.secondary" fontWeight={600}>
                  Transaction type
                </Typography>
                <Chip
                  size="small"
                  label={appointmentTransactionTypeLabel(appointment.source)}
                  color={isWalkInAppointment(appointment) ? 'secondary' : 'info'}
                  variant="outlined"
                />
              </Stack>
              <DetailField
                icon={PaymentsOutlined}
                label="Method"
                value={appointmentPaymentLabel(appointment.paymentMethod)}
              />
              <DetailField
                icon={PaymentsOutlined}
                label="Status"
                value={appointmentPaymentStatusLabel(appointment.paymentStatus)}
              />
              {appointment.discountNote ? (
                <DetailField
                  icon={InfoOutlined}
                  label="Discount reason"
                  value={appointment.discountNote}
                />
              ) : null}
              <PaymentReceipt appointment={appointment} />
              <HealthAnswers appointment={appointment} />
            </SectionCard>
          </Grid>

          {description ? (
            <Grid size={{ xs: 12 }}>
              <Paper
                variant="outlined"
                sx={{
                  p: 2.5,
                  borderColor: palette.border,
                  bgcolor: palette.paper,
                }}
              >
                <Typography
                  variant="caption"
                  color="text.secondary"
                  fontWeight={700}
                  sx={{ display: 'block', mb: 1, textTransform: 'uppercase', letterSpacing: 0.4 }}
                >
                  About this service
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.7 }}>
                  {description}
                </Typography>
              </Paper>
            </Grid>
          ) : null}

          <Grid size={{ xs: 12 }}>
            <Paper
              variant="outlined"
              sx={{
                p: 2,
                borderColor: palette.info,
                bgcolor: `${palette.info}14`,
              }}
            >
              <Stack direction="row" spacing={1.5} alignItems="flex-start">
                <InfoOutlined sx={{ fontSize: 20, color: palette.info, mt: 0.1 }} />
                <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.6 }}>
                  {statusMeta.description}
                </Typography>
              </Stack>
            </Paper>
          </Grid>
        </Grid>
      </Box>
    </Paper>
  );
}

function HealthAnswers({ appointment }) {
  const answers = appointment?.healthQuestionnaire?.answers;
  if (!Array.isArray(answers) || answers.length === 0) return null;
  return (
    <Box sx={{ mt: 1.5 }}>
      <Typography variant="caption" color="text.secondary" fontWeight={700} display="block" sx={{ mb: 0.75 }}>
        Health questionnaire
      </Typography>
      <Stack spacing={0.5}>
        {answers.map((item) => (
          <Typography key={item.id || item.label} variant="body2">
            {item.label || item.id}
            {': '}
            {String(item.answer || '').toLowerCase() === 'yes' ? 'Yes' : 'No'}
            {item.details ? ` — ${item.details}` : ''}
          </Typography>
        ))}
      </Stack>
    </Box>
  );
}

HealthAnswers.propTypes = {
  appointment: PropTypes.object.isRequired,
};

function PaymentReceipt({ appointment }) {
  const receipt = appointmentReceipt(appointment);
  return (
    <Box
      sx={{
        mt: 1,
        p: 1.5,
        borderRadius: 1.5,
        bgcolor: palette.backgroundAlt,
        border: `1px solid ${palette.border}`,
      }}
    >
      <Typography
        variant="caption"
        color="text.secondary"
        fontWeight={700}
        sx={{ display: 'block', mb: 1, textTransform: 'uppercase', letterSpacing: 0.4 }}
      >
        Receipt
      </Typography>
      <Stack spacing={0.75}>
        {receipt.lines.map((line, index) => (
          <Stack
            key={`${line.label}-${index}`}
            direction="row"
            justifyContent="space-between"
            spacing={1}
            sx={line.emphasis ? { pt: 0.5, borderTop: `1px solid ${palette.border}` } : undefined}
          >
            <Typography
              variant="body2"
              color={line.amount < 0 ? 'error.main' : 'text.primary'}
              fontWeight={line.emphasis ? 700 : 500}
              sx={{ minWidth: 0 }}
            >
              {line.label}
            </Typography>
            <Typography
              variant="body2"
              fontWeight={line.emphasis ? 700 : 600}
              color={line.amount < 0 ? 'error.main' : 'text.primary'}
              sx={{ flexShrink: 0 }}
            >
              {line.amount < 0
                ? `−${formatAppointmentAmount(Math.abs(line.amount))}`
                : formatAppointmentAmount(line.amount)}
            </Typography>
          </Stack>
        ))}
      </Stack>
    </Box>
  );
}

PaymentReceipt.propTypes = {
  appointment: PropTypes.object.isRequired,
};

AppointmentDetailPanel.propTypes = {
  appointment: PropTypes.object.isRequired,
  matchedService: PropTypes.object,
  services: PropTypes.array,
  clientProfile: PropTypes.object,
  updating: PropTypes.bool,
  canApprove: PropTypes.bool,
  onStatusChange: PropTypes.func,
  onAssignDoctor: PropTypes.func,
  onSaveAdminRemark: PropTypes.func,
  onOpenReschedule: PropTypes.func,
};

export default AppointmentDetailPanel;
