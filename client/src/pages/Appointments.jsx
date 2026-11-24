import { useMemo, useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Chip,
  IconButton,
  InputAdornment,
  ListItemIcon,
  ListItemText,
  Menu,
  MenuItem,
  Paper,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import {
  CheckCircleOutline,
  EventNote,
  MoreVert,
  Search,
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import { updateAppointment } from '../api/appointments';
import { canApproveReservations } from '../api/roles';
import ResponsiveTableCards from '../components/cards/ResponsiveTableCards';
import AppointmentsSkeleton from '../components/skeletons/AppointmentsSkeleton';
import RescheduleAppointmentDialog from '../components/dialogs/RescheduleAppointmentDialog';
import ReportExportButtons from '../components/buttons/ReportExportButtons';
import { useAppointmentsRealtime } from '../hooks/useAppointmentsRealtime';
import { usePermissions } from '../contexts/PermissionsContext';
import { palette } from '../theme/colors';
import {
  appointmentClientTypeLabel,
  appointmentPaymentLabel,
  appointmentPaymentStatusLabel,
  appointmentTimingLabel,
  appointmentReceipt,
  appointmentTransactionTypeLabel,
  filterAppointments,
  formatAppointmentAmount,
  formatBookingNumber,
  isAppointmentVip,
  isWalkInAppointment,
} from '../utils/appointments';
import { appointmentDiscountTag } from '../utils/appointmentDiscount';
import {
  APPOINTMENT_STATUSES,
  appointmentStatusColor,
  appointmentStatusLabel,
  normalizeAppointmentStatus,
} from '../utils/appointmentStatus';
import {
  buildAppointmentsReport,
  exportReportExcel,
  exportReportPdf,
} from '../utils/reportExport';

function AppointmentsPage() {
  const navigate = useNavigate();
  const { roleKey } = usePermissions();
  const canApprove = canApproveReservations(roleKey);
  const { appointments, loading, error, setAppointments } = useAppointmentsRealtime();
  const [message, setMessage] = useState('');
  const [updatingId, setUpdatingId] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [timingFilter, setTimingFilter] = useState('all');
  const [paymentFilter, setPaymentFilter] = useState('all');
  const [actionError, setActionError] = useState('');
  const [exporting, setExporting] = useState(false);
  const [menuAnchor, setMenuAnchor] = useState(null);
  const [menuAppointment, setMenuAppointment] = useState(null);
  const [rescheduleTarget, setRescheduleTarget] = useState(null);

  const filteredAppointments = useMemo(
    () => filterAppointments(appointments, {
      searchQuery,
      statusFilter,
      timingFilter,
      paymentFilter,
    }),
    [appointments, searchQuery, statusFilter, timingFilter, paymentFilter],
  );

  const hasActiveFilters = Boolean(
    searchQuery.trim()
    || statusFilter !== 'all'
    || timingFilter !== 'all'
    || paymentFilter !== 'all',
  );

  const exportFilterLabel = useMemo(() => {
    if (!hasActiveFilters) return 'All';
    const parts = [];
    if (searchQuery.trim()) parts.push(`search:${searchQuery.trim()}`);
    if (statusFilter !== 'all') parts.push(statusFilter);
    if (timingFilter !== 'all') parts.push(timingFilter);
    if (paymentFilter !== 'all') parts.push(paymentFilter);
    return parts.join(' · ') || 'Filtered';
  }, [hasActiveFilters, searchQuery, statusFilter, timingFilter, paymentFilter]);

  const handleOpenDetail = (appointment) => {
    navigate(`/dashboard/appointments/${appointment.id}`);
  };

  const applyUpdated = (updated) => {
    setAppointments((current) =>
      current.map((item) => (item.id === updated.id ? updated : item)),
    );
  };

  const handleSetStatus = async (appointment, status, event) => {
    event?.stopPropagation?.();
    if (!canApprove || !appointment) return;

    setMenuAnchor(null);
    setMenuAppointment(null);

    if (status === 'reschedule') {
      setRescheduleTarget(appointment);
      return;
    }

    setUpdatingId(appointment.id);
    setActionError('');
    setMessage('');

    try {
      const updated = await updateAppointment(appointment.id, { status });
      applyUpdated(updated);
      setMessage(`Appointment marked as ${appointmentStatusLabel(updated)}.`);
    } catch (err) {
      setActionError(err.message || 'Failed to update appointment');
    } finally {
      setUpdatingId('');
    }
  };

  const handleQuickApprove = async (appointment, event) => {
    event?.stopPropagation?.();
    const status = normalizeAppointmentStatus(appointment.status, appointment.confirmed);
    await handleSetStatus(
      appointment,
      status === 'pending' ? 'approved' : 'pending',
      event,
    );
  };

  const handleRescheduleSave = async (payload) => {
    if (!rescheduleTarget) return;
    setUpdatingId(rescheduleTarget.id);
    setActionError('');
    setMessage('');
    try {
      const updated = await updateAppointment(rescheduleTarget.id, payload);
      applyUpdated(updated);
      setMessage('Appointment rescheduled.');
      setRescheduleTarget(null);
    } catch (err) {
      setActionError(err.message || 'Failed to reschedule appointment');
      throw err;
    } finally {
      setUpdatingId('');
    }
  };

  const clearFilters = () => {
    setSearchQuery('');
    setStatusFilter('all');
    setTimingFilter('all');
    setPaymentFilter('all');
  };

  const handleExportExcel = async () => {
    setExporting(true);
    setActionError('');
    try {
      await exportReportExcel(buildAppointmentsReport({
        appointments: filteredAppointments,
        filterLabel: exportFilterLabel,
      }));
    } catch (err) {
      setActionError(err.message || 'Failed to export Excel');
    } finally {
      setExporting(false);
    }
  };

  const handleExportPdf = async () => {
    setExporting(true);
    setActionError('');
    try {
      await exportReportPdf(buildAppointmentsReport({
        appointments: filteredAppointments,
        filterLabel: exportFilterLabel,
      }));
    } catch (err) {
      setActionError(err.message || 'Failed to export PDF');
    } finally {
      setExporting(false);
    }
  };

  const columns = [
    {
      id: 'booking',
      label: 'Booking #',
      render: (appointment) => (
        <Typography variant="body2" sx={{ fontFamily: 'monospace', fontWeight: 600 }}>
          {formatBookingNumber(appointment)}
        </Typography>
      ),
    },
    {
      id: 'service',
      label: 'Service',
      render: (appointment) => (
        <Typography variant="body2" sx={{ fontWeight: 600 }}>
          {appointment.service || '—'}
        </Typography>
      ),
    },
    {
      id: 'client',
      label: 'Client',
      render: (appointment) => {
        const vip = isAppointmentVip(appointment);
        return (
          <Stack spacing={0.25}>
            <Stack direction="row" spacing={0.75} alignItems="center" flexWrap="wrap" useFlexGap>
              <Typography variant="body2">{appointment.name || '—'}</Typography>
              <Chip
                size="small"
                label={appointmentClientTypeLabel(appointment)}
                color={vip ? 'warning' : 'default'}
                variant={vip ? 'filled' : 'outlined'}
                sx={{ height: 20, fontSize: '0.7rem' }}
              />
            </Stack>
            <Typography variant="caption" color="text.secondary">
              {appointment.email || '—'}
            </Typography>
          </Stack>
        );
      },
    },
    {
      id: 'specialist',
      label: 'Specialist',
      render: (appointment) => appointment.doctor || '—',
    },
    {
      id: 'schedule',
      label: 'Schedule',
      render: (appointment) => (
        <Stack spacing={0.25}>
          <Typography variant="body2">
            {appointment.date || '—'}
            {' · '}
            {appointment.timeSlot || '—'}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            {appointmentTimingLabel(appointment)}
          </Typography>
        </Stack>
      ),
    },
    {
      id: 'payment',
      label: 'Payment',
      render: (appointment) => (
        <Stack spacing={0.25}>
          <Typography variant="body2">
            {appointmentPaymentLabel(appointment.paymentMethod)}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            {appointmentPaymentStatusLabel(appointment.paymentStatus)}
          </Typography>
        </Stack>
      ),
    },
    {
      id: 'amount',
      label: 'Paid',
      render: (appointment) => {
        const tag = appointmentDiscountTag(appointment);
        const receipt = appointmentReceipt(appointment);
        return (
          <Stack spacing={0.25}>
            <Typography variant="body2" fontWeight={600}>
              {formatAppointmentAmount(receipt.amountPaid)}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {receipt.feeOnly ? 'Reservation fee' : 'Amount paid'}
              {receipt.total !== receipt.amountPaid
                ? ` · Total ${formatAppointmentAmount(receipt.total)}`
                : ''}
            </Typography>
            {receipt.balance > 0 ? (
              <Typography variant="caption">
                Balance {formatAppointmentAmount(receipt.balance)}
              </Typography>
            ) : null}
            {tag ? (
              <Typography variant="caption" color="error.main" fontWeight={600}>
                {tag.label}
              </Typography>
            ) : null}
          </Stack>
        );
      },
    },
    {
      id: 'type',
      label: 'Type',
      render: (appointment) => (
        <Chip
          size="small"
          label={appointmentTransactionTypeLabel(appointment.source)}
          color={isWalkInAppointment(appointment) ? 'secondary' : 'info'}
          variant="outlined"
        />
      ),
    },
    {
      id: 'status',
      label: 'Status',
      render: (appointment) => (
        <Chip
          size="small"
          label={appointmentStatusLabel(appointment)}
          color={appointmentStatusColor(appointment)}
          variant={
            normalizeAppointmentStatus(appointment.status, appointment.confirmed) === 'pending'
              ? 'outlined'
              : 'filled'
          }
        />
      ),
    },
  ];

  return (
    <Box>
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        spacing={1.5}
        alignItems={{ xs: 'stretch', sm: 'center' }}
        justifyContent="space-between"
        sx={{ mb: 2.5 }}
      >
        <Stack direction="row" spacing={1.25} alignItems="center">
          <EventNote sx={{ color: palette.primary }} />
          <Box>
            <Typography variant="h6" sx={{ fontWeight: 700, lineHeight: 1.2 }}>
              Appointments
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Live bookings update automatically as clients schedule or pay.
            </Typography>
          </Box>
        </Stack>

        <ReportExportButtons
          onExportExcel={handleExportExcel}
          onExportPdf={handleExportPdf}
          disabled={loading || exporting || filteredAppointments.length === 0}
          excelLabel="Excel"
          pdfLabel="PDF"
        />
      </Stack>

      {error ? <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert> : null}
      {actionError ? <Alert severity="error" sx={{ mb: 2 }} onClose={() => setActionError('')}>{actionError}</Alert> : null}
      {message ? <Alert severity="success" sx={{ mb: 2 }} onClose={() => setMessage('')}>{message}</Alert> : null}

      {loading ? (
        <AppointmentsSkeleton />
      ) : (
        <>
          <Paper
            variant="outlined"
            sx={{
              p: 2,
              mb: 2,
              borderColor: palette.border,
              bgcolor: palette.paper,
              borderRadius: 2,
            }}
          >
            <Stack
              direction={{ xs: 'column', md: 'row' }}
              spacing={1.5}
              alignItems={{ xs: 'stretch', md: 'center' }}
            >
              <TextField
                size="small"
                placeholder="Search service, client, specialist, or date"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <Search fontSize="small" />
                    </InputAdornment>
                  ),
                }}
                sx={{ flex: 1 }}
              />
              <TextField
                select
                size="small"
                label="Status"
                value={statusFilter}
                onChange={(event) => setStatusFilter(event.target.value)}
                sx={{ minWidth: 150 }}
              >
                <MenuItem value="all">All statuses</MenuItem>
                {APPOINTMENT_STATUSES.map((item) => (
                  <MenuItem key={item.value} value={item.value}>{item.label}</MenuItem>
                ))}
              </TextField>
              <TextField
                select
                size="small"
                label="Timing"
                value={timingFilter}
                onChange={(event) => setTimingFilter(event.target.value)}
                sx={{ minWidth: 140 }}
              >
                <MenuItem value="all">All dates</MenuItem>
                <MenuItem value="upcoming">Upcoming</MenuItem>
                <MenuItem value="past">Past</MenuItem>
              </TextField>
              <TextField
                select
                size="small"
                label="Payment"
                value={paymentFilter}
                onChange={(event) => setPaymentFilter(event.target.value)}
                sx={{ minWidth: 140 }}
              >
                <MenuItem value="all">All payments</MenuItem>
                <MenuItem value="cash">Cash</MenuItem>
                <MenuItem value="online">Online</MenuItem>
              </TextField>
              {hasActiveFilters ? (
                <Button onClick={clearFilters}>Clear filters</Button>
              ) : null}
            </Stack>
          </Paper>

          <ResponsiveTableCards
            items={filteredAppointments}
            getRowKey={(appointment) => appointment.id}
            columns={columns}
            onItemClick={handleOpenDetail}
            emptyMessage={
              hasActiveFilters
                ? 'No appointments match your filters.'
                : 'No appointments yet.'
            }
            renderActions={(appointment) => (
              canApprove ? (
                <Stack direction="row" spacing={0.25} onClick={(event) => event.stopPropagation()}>
                  {normalizeAppointmentStatus(appointment.status, appointment.confirmed) === 'pending' ? (
                    <Tooltip title="Approve">
                      <span>
                        <IconButton
                          size="small"
                          color="success"
                          disabled={updatingId === appointment.id}
                          onClick={(event) => handleQuickApprove(appointment, event)}
                        >
                          <CheckCircleOutline fontSize="small" />
                        </IconButton>
                      </span>
                    </Tooltip>
                  ) : null}
                  <Tooltip title="Update status">
                    <span>
                      <IconButton
                        size="small"
                        disabled={updatingId === appointment.id}
                        onClick={(event) => {
                          event.stopPropagation();
                          setMenuAnchor(event.currentTarget);
                          setMenuAppointment(appointment);
                        }}
                      >
                        <MoreVert fontSize="small" />
                      </IconButton>
                    </span>
                  </Tooltip>
                </Stack>
              ) : null
            )}
            renderCard={(appointment) => {
              const tag = appointmentDiscountTag(appointment);
              return (
                <Paper
                  variant="outlined"
                  sx={{
                    p: 2,
                    borderColor: palette.border,
                    bgcolor: palette.paper,
                    borderRadius: 2,
                    height: '100%',
                    cursor: 'pointer',
                    transition: 'border-color 0.2s ease, box-shadow 0.2s ease',
                    '&:hover': {
                      borderColor: palette.primary,
                      boxShadow: `0 0 0 1px ${palette.primary}22`,
                    },
                  }}
                >
                  <Stack spacing={1.25}>
                    <Stack direction="row" justifyContent="space-between" alignItems="start" spacing={1}>
                      <Box>
                        <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                          {appointment.service || 'Appointment'}
                        </Typography>
                        <Typography variant="caption" color="text.secondary" sx={{ fontFamily: 'monospace' }}>
                          {formatBookingNumber(appointment)}
                        </Typography>
                      </Box>
                      <Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap justifyContent="flex-end">
                        <Chip
                          size="small"
                          label={appointmentClientTypeLabel(appointment)}
                          color={isAppointmentVip(appointment) ? 'warning' : 'default'}
                          variant={isAppointmentVip(appointment) ? 'filled' : 'outlined'}
                        />
                        <Chip
                          size="small"
                          label={appointmentTransactionTypeLabel(appointment.source)}
                          color={isWalkInAppointment(appointment) ? 'secondary' : 'info'}
                          variant="outlined"
                        />
                        <Chip
                          size="small"
                          label={appointmentStatusLabel(appointment)}
                          color={appointmentStatusColor(appointment)}
                          variant={
                            normalizeAppointmentStatus(appointment.status, appointment.confirmed) === 'pending'
                              ? 'outlined'
                              : 'filled'
                          }
                        />
                      </Stack>
                    </Stack>
                    <Typography variant="body2">{appointment.name || '—'}</Typography>
                    <Typography variant="caption" color="text.secondary">
                      {appointment.email || '—'}
                    </Typography>
                    <Typography variant="body2">
                      {appointment.doctor || '—'}
                    </Typography>
                    <Typography variant="body2">
                      {appointment.date || '—'}
                      {' · '}
                      {appointment.timeSlot || '—'}
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      {appointmentPaymentLabel(appointment.paymentMethod)}
                      {' · '}
                      {appointmentPaymentStatusLabel(appointment.paymentStatus)}
                      {' · '}
                      {appointmentReceipt(appointment).feeOnly ? 'Reservation fee ' : 'Paid '}
                      {formatAppointmentAmount(appointmentReceipt(appointment).amountPaid)}
                      {appointmentReceipt(appointment).balance > 0
                        ? ` · Balance ${formatAppointmentAmount(appointmentReceipt(appointment).balance)}`
                        : ''}
                    </Typography>
                    {tag ? (
                      <Typography variant="caption" color="error.main" fontWeight={600}>
                        {tag.label}
                      </Typography>
                    ) : null}
                    {canApprove ? (
                      <Button
                        size="small"
                        variant="outlined"
                        disabled={updatingId === appointment.id}
                        onClick={(event) => {
                          event.stopPropagation();
                          setMenuAnchor(event.currentTarget);
                          setMenuAppointment(appointment);
                        }}
                      >
                        Update status
                      </Button>
                    ) : null}
                  </Stack>
                </Paper>
              );
            }}
          />
        </>
      )}

      <Menu
        anchorEl={menuAnchor}
        open={Boolean(menuAnchor) && Boolean(menuAppointment)}
        onClose={() => {
          setMenuAnchor(null);
          setMenuAppointment(null);
        }}
      >
        {APPOINTMENT_STATUSES.map((item) => (
          <MenuItem
            key={item.value}
            selected={
              menuAppointment
              && normalizeAppointmentStatus(menuAppointment.status, menuAppointment.confirmed) === item.value
            }
            onClick={(event) => handleSetStatus(menuAppointment, item.value, event)}
          >
            <ListItemIcon>
              <Chip size="small" label=" " color={item.color} sx={{ width: 18, height: 18 }} />
            </ListItemIcon>
            <ListItemText
              primary={item.label}
              secondary={item.description}
              secondaryTypographyProps={{ variant: 'caption' }}
            />
          </MenuItem>
        ))}
      </Menu>

      <RescheduleAppointmentDialog
        open={Boolean(rescheduleTarget)}
        appointment={rescheduleTarget}
        saving={Boolean(rescheduleTarget && updatingId === rescheduleTarget.id)}
        onClose={() => setRescheduleTarget(null)}
        onSave={handleRescheduleSave}
      />
    </Box>
  );
}

export default AppointmentsPage;
