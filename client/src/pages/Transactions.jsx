import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Alert,
  Box,
  Button,
  Chip,
  IconButton,
  Paper,
  Skeleton,
  Stack,
  Typography,
} from '@mui/material';
import { alpha } from '@mui/material/styles';
import AddIcon from '@mui/icons-material/Add';
import ChevronLeftIcon from '@mui/icons-material/ChevronLeft';
import ChevronRightIcon from '@mui/icons-material/ChevronRight';
import PointOfSaleIcon from '@mui/icons-material/PointOfSale';
import TodayOutlinedIcon from '@mui/icons-material/TodayOutlined';
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isBefore,
  isSameDay,
  isSameMonth,
  startOfDay,
  startOfMonth,
  startOfWeek,
} from 'date-fns';
import BookAppointmentDialog from '../components/appointments/BookAppointmentDialog';
import { canManageTransactions } from '../api/roles';
import { fetchAppointments } from '../api/appointments';
import { fetchUsers, isDoctorRole, isUserArchived } from '../api/users';
import { collection, onSnapshot } from 'firebase/firestore';
import { db } from '../config/firebase';
import { hasBookableDoctor } from '../utils/doctorAvailability';
import { useAppointmentsRealtime } from '../hooks/useAppointmentsRealtime';
import { usePermissions } from '../contexts/PermissionsContext';
import {
  appointmentClientTypeLabel,
  appointmentPaymentLabel,
  appointmentPaymentStatusLabel,
  appointmentReceipt,
  appointmentTransactionTypeLabel,
  formatAppointmentAmount,
  formatBookingNumber,
  isAppointmentVip,
  isWalkInAppointment,
  parseAppointmentDateTime,
  sortAppointments,
} from '../utils/appointments';
import { appointmentDiscountTag } from '../utils/appointmentDiscount';
import {
  appointmentStatusColor,
  appointmentStatusLabel,
  normalizeAppointmentStatus,
} from '../utils/appointmentStatus';
import {
  MAX_CLIENTS_PER_DAY,
  isDayFullyBooked,
  remainingClientSlots,
} from '../utils/bookingLimits';
import { palette } from '../theme/colors';

function appointmentDayKey(row) {
  const at = parseAppointmentDateTime(row);
  if (at) return format(at, 'yyyy-MM-dd');
  const raw = String(row?.date || '').trim();
  const match = raw.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (!match) return '';
  const month = String(Number(match[1])).padStart(2, '0');
  const day = String(Number(match[2])).padStart(2, '0');
  return `${match[3]}-${month}-${day}`;
}

function sortByTime(a, b) {
  const atA = parseAppointmentDateTime(a)?.getTime() || 0;
  const atB = parseAppointmentDateTime(b)?.getTime() || 0;
  return atA - atB;
}

/** POS allows today and future dates (walk-ins). */
function isPosBookableDate(date) {
  return !isBefore(startOfDay(date), startOfDay(new Date()));
}

function TransactionsPage() {
  const navigate = useNavigate();
  const { roleKey } = usePermissions();
  const canManage = canManageTransactions(roleKey);
  const { appointments, loading, error, setAppointments } = useAppointmentsRealtime();
  const [monthCursor, setMonthCursor] = useState(() => startOfMonth(new Date()));
  const [selectedDate, setSelectedDate] = useState(() => new Date());
  const [bookOpen, setBookOpen] = useState(false);
  const [bookDate, setBookDate] = useState(null);
  const [message, setMessage] = useState('');
  const [users, setUsers] = useState([]);
  const [usersLoading, setUsersLoading] = useState(true);

  useEffect(() => {
    let pollingId = 0;
    const loadUsers = () => {
      fetchUsers()
        .then((data) => setUsers(Array.isArray(data) ? data : []))
        .catch(() => setUsers([]))
        .finally(() => setUsersLoading(false));
    };
    const unsubscribe = onSnapshot(
      collection(db, 'users'),
      (snapshot) => {
        if (pollingId) {
          window.clearInterval(pollingId);
          pollingId = 0;
        }
        setUsers(snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() })));
        setUsersLoading(false);
      },
      () => {
        loadUsers();
        if (!pollingId) pollingId = window.setInterval(loadUsers, 4000);
      },
    );
    return () => {
      unsubscribe();
      if (pollingId) window.clearInterval(pollingId);
    };
  }, []);

  const doctors = useMemo(
    () => users.filter((user) => isDoctorRole(user.role) && !isUserArchived(user)),
    [users],
  );

  const byDay = useMemo(() => {
    const map = new Map();
    appointments.forEach((row) => {
      const key = appointmentDayKey(row);
      if (!key) return;
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(row);
    });
    map.forEach((list, key) => {
      map.set(key, [...list].sort(sortByTime));
    });
    return map;
  }, [appointments]);

  const calendarDays = useMemo(() => {
    const start = startOfWeek(startOfMonth(monthCursor), { weekStartsOn: 0 });
    const end = endOfWeek(endOfMonth(monthCursor), { weekStartsOn: 0 });
    return eachDayOfInterval({ start, end });
  }, [monthCursor]);

  const selectedKey = format(selectedDate, 'yyyy-MM-dd');
  const selectedAppointments = byDay.get(selectedKey) || [];
  const selectedDayFull = isDayFullyBooked(selectedAppointments.length);
  const selectedDoctorClosed = !hasBookableDoctor(doctors, selectedDate);
  const canBookSelected = isPosBookableDate(selectedDate) && !selectedDayFull && !selectedDoctorClosed;

  const openBookingForDate = useCallback((date) => {
    const key = format(date, 'yyyy-MM-dd');
    const dayCount = (byDay.get(key) || []).length;
    const doctorOpen = hasBookableDoctor(doctors, date);
    if (!isPosBookableDate(date) || isDayFullyBooked(dayCount) || !doctorOpen) {
      setSelectedDate(date);
      if (!doctorOpen) {
        setMessage('No specialist is available on this date.');
      } else if (isDayFullyBooked(dayCount)) {
        setMessage(`This day is fully booked (${MAX_CLIENTS_PER_DAY}/${MAX_CLIENTS_PER_DAY}).`);
      } else {
        setMessage('');
      }
      return;
    }
    setSelectedDate(date);
    setBookDate(date);
    setBookOpen(true);
    setMessage('');
  }, [byDay, doctors]);

  const handleDayClick = (day) => {
    // Select only — view bookings in the side panel. Use Book to create.
    setSelectedDate(day);
    setMessage('');
  };

  const handleBooked = async () => {
    setMessage('Booking saved. Payment stays Pending until confirmed.');
    try {
      const data = await fetchAppointments();
      setAppointments(sortAppointments(Array.isArray(data) ? data : []));
    } catch {
      // Realtime listener may still pick it up.
    }
  };

  if (!canManage) {
    return (
      <Alert severity="warning">
        Only admin or receptionist accounts can use Point of Sale.
      </Alert>
    );
  }

  return (
    <Box>
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        justifyContent="space-between"
        alignItems={{ xs: 'stretch', sm: 'center' }}
        spacing={1.5}
        sx={{ mb: 2.5 }}
      >
        <Stack direction="row" spacing={1.25} alignItems="center">
          <PointOfSaleIcon sx={{ color: palette.primary }} />
          <Box>
            <Typography variant="h5" fontWeight={700}>
              Point of Sale
            </Typography>
            <Typography variant="body2" color="text.secondary">
              Click a date to set an appointment — same flow as the customer calendar, with payment at checkout.
            </Typography>
          </Box>
        </Stack>
      </Stack>

      {error ? <Alert severity="error" sx={{ mb: 2 }}>{error}</Alert> : null}
      {message ? (
        <Alert severity="success" sx={{ mb: 2 }} onClose={() => setMessage('')}>
          {message}
        </Alert>
      ) : null}

      <Stack direction={{ xs: 'column', lg: 'row' }} spacing={2} alignItems="stretch">
        <Paper
          variant="outlined"
          sx={{
            flex: { lg: '1 1 58%' },
            p: 2,
            borderColor: palette.border,
            bgcolor: palette.paper,
            borderRadius: 2,
            height: '90vh',
            maxHeight: '90vh',
            display: 'flex',
            flexDirection: 'column',
            minHeight: 0,
          }}
        >
          <Stack
            direction="row"
            justifyContent="space-between"
            alignItems="center"
            sx={{ mb: 1.5, flexShrink: 0 }}
          >
            <Typography variant="subtitle1" fontWeight={700}>
              {format(monthCursor, 'MMMM yyyy')}
            </Typography>
            <Stack direction="row" spacing={0.5} alignItems="center">
              <IconButton
                aria-label="Previous month"
                onClick={() => setMonthCursor((prev) => addMonths(prev, -1))}
                size="small"
              >
                <ChevronLeftIcon />
              </IconButton>
              <Button
                size="small"
                startIcon={<TodayOutlinedIcon />}
                onClick={() => {
                  const today = new Date();
                  setMonthCursor(startOfMonth(today));
                  setSelectedDate(today);
                }}
              >
                Today
              </Button>
              <IconButton
                aria-label="Next month"
                onClick={() => setMonthCursor((prev) => addMonths(prev, 1))}
                size="small"
              >
                <ChevronRightIcon />
              </IconButton>
            </Stack>
          </Stack>

          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: 'repeat(7, 1fr)',
              gap: 0.5,
              mb: 0.5,
              flexShrink: 0,
            }}
          >
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((label) => (
              <Typography
                key={label}
                variant="caption"
                color="text.secondary"
                fontWeight={600}
                sx={{ textAlign: 'center', py: 0.5 }}
              >
                {label}
              </Typography>
            ))}
          </Box>

          {loading || usersLoading ? (
            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: 'repeat(7, 1fr)',
                gridAutoRows: '1fr',
                gap: 0.5,
                flex: 1,
                minHeight: 0,
              }}
            >
              {Array.from({ length: 35 }).map((_, index) => (
                <Skeleton key={index} variant="rounded" sx={{ height: '100%', minHeight: 72 }} />
              ))}
            </Box>
          ) : (
            <Box
              sx={{
                display: 'grid',
                gridTemplateColumns: 'repeat(7, 1fr)',
                gridAutoRows: '1fr',
                gap: 0.5,
                flex: 1,
                minHeight: 0,
              }}
            >
              {calendarDays.map((day) => {
                const key = format(day, 'yyyy-MM-dd');
                const dayAppointments = byDay.get(key) || [];
                const count = dayAppointments.length;
                const full = isDayFullyBooked(count);
                const doctorClosed = !hasBookableDoctor(doctors, day);
                const inMonth = isSameMonth(day, monthCursor);
                const selected = isSameDay(day, selectedDate);
                const isToday = isSameDay(day, new Date());
                const bookable = isPosBookableDate(day) && !full && !doctorClosed;

                return (
                  <Box
                    key={key}
                    component="button"
                    type="button"
                    onClick={() => handleDayClick(day)}
                    title={
                      doctorClosed
                        ? 'No specialist available — click to view'
                        : full
                          ? `Fully booked (${MAX_CLIENTS_PER_DAY}/${MAX_CLIENTS_PER_DAY}) — click to view clients`
                          : count > 0
                            ? `${count} / ${MAX_CLIENTS_PER_DAY} reserved — click to view`
                            : bookable
                              ? 'Click to view this day, then tap Book to create'
                              : `${count} / ${MAX_CLIENTS_PER_DAY} reserved — click to view`
                    }
                    sx={{
                      minHeight: 0,
                      height: '100%',
                      p: 0.75,
                      borderRadius: 1.5,
                      border: '1px solid',
                      borderColor: selected ? 'primary.main' : palette.border,
                      bgcolor: full || doctorClosed
                        ? alpha('#9e9e9e', 0.22)
                        : selected
                          ? alpha(palette.primary || '#1976d2', 0.08)
                          : inMonth
                            ? palette.paper
                            : alpha(palette.border || '#e0e0e0', 0.35),
                      cursor: 'pointer',
                      opacity: (full || doctorClosed) && !selected ? 0.78 : 1,
                      textAlign: 'left',
                      font: 'inherit',
                      color: 'inherit',
                      transition: 'border-color 0.15s ease, background-color 0.15s ease',
                      '&:hover': {
                        borderColor: 'primary.main',
                      },
                    }}
                  >
                    <Typography
                      variant="caption"
                      fontWeight={isToday || selected ? 700 : 500}
                      color={
                        full || doctorClosed
                          ? 'text.disabled'
                          : inMonth
                            ? (isToday ? 'primary.main' : 'text.primary')
                            : 'text.disabled'
                      }
                      sx={{ display: 'block', mb: 0.5 }}
                    >
                      {format(day, 'd')}
                    </Typography>
                    {doctorClosed ? (
                      <Chip
                        size="small"
                        label="Off"
                        sx={{
                          height: 20,
                          fontSize: '0.65rem',
                          fontWeight: 700,
                          bgcolor: alpha('#616161', 0.2),
                        }}
                      />
                    ) : full ? (
                      <Chip
                        size="small"
                        label="Full"
                        sx={{
                          height: 20,
                          fontSize: '0.65rem',
                          fontWeight: 700,
                          bgcolor: alpha('#616161', 0.2),
                        }}
                      />
                    ) : count > 0 ? (
                      <Chip
                        size="small"
                        label={`${count}/${MAX_CLIENTS_PER_DAY}`}
                        color="primary"
                        sx={{ height: 20, fontSize: '0.65rem', fontWeight: 700 }}
                      />
                    ) : bookable ? (
                      <Typography variant="caption" color="primary.main" sx={{ fontSize: '0.65rem' }}>
                        Book
                      </Typography>
                    ) : null}
                  </Box>
                );
              })}
            </Box>
          )}
        </Paper>

        <Paper
          variant="outlined"
          sx={{
            flex: { lg: '1 1 42%' },
            p: 2,
            borderColor: palette.border,
            bgcolor: palette.paper,
            borderRadius: 2,
            height: { lg: '90vh' },
            maxHeight: { lg: '90vh' },
            minHeight: 360,
            overflow: 'auto',
          }}
        >
          <Stack
            direction="row"
            justifyContent="space-between"
            alignItems="flex-start"
            spacing={1}
            sx={{ mb: 1 }}
          >
            <Box>
              <Typography variant="subtitle1" fontWeight={700}>
                {format(selectedDate, 'EEEE, MMM d, yyyy')}
              </Typography>
              <Typography variant="body2" color="text.secondary">
                {selectedAppointments.length === 0
                  ? 'No appointments on this date.'
                  : selectedDayFull
                    ? `Fully booked · ${selectedAppointments.length} client${selectedAppointments.length === 1 ? '' : 's'}`
                    : `${selectedAppointments.length} appointment${selectedAppointments.length === 1 ? '' : 's'}`}
                {selectedDoctorClosed
                  ? ' · Clinic closed'
                  : !selectedDayFull
                    ? ` · ${selectedAppointments.length}/${MAX_CLIENTS_PER_DAY} slots · ${remainingClientSlots(selectedAppointments.length)} left`
                    : ''}
              </Typography>
            </Box>
            {isPosBookableDate(selectedDate) ? (
              <Button
                size="small"
                variant="contained"
                startIcon={<AddIcon />}
                disabled={!canBookSelected}
                onClick={() => openBookingForDate(selectedDate)}
              >
                Book
              </Button>
            ) : null}
          </Stack>

          {loading ? (
            <Stack spacing={1.5}>
              {Array.from({ length: 3 }).map((_, index) => (
                <Skeleton key={index} variant="rounded" height={88} />
              ))}
            </Stack>
          ) : (
            <Stack spacing={1.25}>
              {selectedAppointments.map((row) => {
                const vip = isAppointmentVip(row);
                const discountTag = appointmentDiscountTag(row);
                const statusValue = normalizeAppointmentStatus(row.status, row.confirmed);
                return (
                  <Box
                    key={row.id}
                    onClick={() => navigate(`/dashboard/appointments/${row.id}`)}
                    sx={{
                      p: 1.5,
                      borderRadius: 2,
                      border: '1px solid',
                      borderColor: palette.border,
                      cursor: 'pointer',
                      '&:hover': {
                        borderColor: 'primary.main',
                        bgcolor: alpha(palette.primary || '#1976d2', 0.04),
                      },
                    }}
                  >
                    <Stack spacing={0.75}>
                      <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={1}>
                        <Typography variant="caption" color="text.secondary" fontWeight={600}>
                          Booking #
                        </Typography>
                        <Typography variant="caption" sx={{ fontFamily: 'monospace', fontWeight: 700 }}>
                          {formatBookingNumber(row)}
                        </Typography>
                      </Stack>
                      <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={1}>
                        <Typography variant="caption" color="text.secondary" fontWeight={600}>
                          Type
                        </Typography>
                        <Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap justifyContent="flex-end">
                          <Chip
                            size="small"
                            label={appointmentTransactionTypeLabel(row.source)}
                            color={isWalkInAppointment(row) ? 'secondary' : 'info'}
                            variant="outlined"
                          />
                          <Chip
                            size="small"
                            label={appointmentStatusLabel(row)}
                            color={appointmentStatusColor(row)}
                            variant={statusValue === 'pending' ? 'outlined' : 'filled'}
                          />
                        </Stack>
                      </Stack>
                      <Stack direction="row" justifyContent="space-between" spacing={1}>
                        <Typography variant="caption" color="text.secondary" fontWeight={600}>
                          Date of appointment
                        </Typography>
                        <Typography variant="body2" fontWeight={600}>
                          {row.date || '—'}
                          {row.timeSlot ? ` · ${row.timeSlot}` : ''}
                        </Typography>
                      </Stack>
                      <Stack direction="row" justifyContent="space-between" spacing={1} alignItems="center">
                        <Typography variant="caption" color="text.secondary" fontWeight={600}>
                          Client
                        </Typography>
                        <Stack direction="row" spacing={0.75} alignItems="center" justifyContent="flex-end">
                          <Typography variant="body2" fontWeight={700} textAlign="right">
                            {row.name || '—'}
                          </Typography>
                          <Chip
                            size="small"
                            label={appointmentClientTypeLabel(row)}
                            color={vip ? 'warning' : 'default'}
                            variant={vip ? 'filled' : 'outlined'}
                            sx={{ height: 20, fontSize: '0.7rem' }}
                          />
                        </Stack>
                      </Stack>
                      <Stack direction="row" justifyContent="space-between" spacing={1}>
                        <Typography variant="caption" color="text.secondary" fontWeight={600}>
                          Specialist
                        </Typography>
                        <Typography variant="body2" textAlign="right">
                          {row.doctor || '—'}
                        </Typography>
                      </Stack>
                      <Stack direction="row" justifyContent="space-between" spacing={1}>
                        <Typography variant="caption" color="text.secondary" fontWeight={600}>
                          Service
                        </Typography>
                        <Typography variant="body2" textAlign="right" sx={{ maxWidth: '65%' }}>
                          {row.service || '—'}
                        </Typography>
                      </Stack>
                      <Stack direction="row" justifyContent="space-between" spacing={1} alignItems="center">
                        <Typography variant="caption" color="text.secondary" fontWeight={600}>
                          Payment
                        </Typography>
                        <Stack direction="row" spacing={0.75} alignItems="center" flexWrap="wrap" useFlexGap justifyContent="flex-end">
                          <Chip
                            size="small"
                            label={appointmentPaymentStatusLabel(row.paymentStatus)}
                            color={String(row.paymentStatus || '').toLowerCase() === 'paid' ? 'success' : 'warning'}
                          />
                          <Typography variant="caption">
                            {appointmentPaymentLabel(row.paymentMethod)}
                            {' · '}
                            {appointmentReceipt(row).feeOnly ? 'Reservation fee ' : 'Paid '}
                            {formatAppointmentAmount(appointmentReceipt(row).amountPaid)}
                            {appointmentReceipt(row).balance > 0
                              ? ` · Balance ${formatAppointmentAmount(appointmentReceipt(row).balance)}`
                              : ''}
                          </Typography>
                        </Stack>
                      </Stack>
                      {discountTag ? (
                        <Stack direction="row" justifyContent="flex-end">
                          <Typography variant="caption" color="error.main" fontWeight={700}>
                            {discountTag.label}
                          </Typography>
                        </Stack>
                      ) : null}
                    </Stack>
                  </Box>
                );
              })}

              {selectedDoctorClosed ? (
                <Alert severity="warning" sx={{ mt: 1 }}>
                  No specialist is available on this date.
                </Alert>
              ) : selectedAppointments.length === 0 && canBookSelected ? (
                <Alert severity="info" sx={{ mt: 1 }}>
                  Tip: select a date to review bookings, then tap Book to create a new appointment.
                </Alert>
              ) : selectedDayFull ? (
                <Alert severity="warning" sx={{ mt: 1 }}>
                  This day is full. Book is disabled — you can still review the clients listed above.
                </Alert>
              ) : null}
            </Stack>
          )}
        </Paper>
      </Stack>

      <BookAppointmentDialog
        open={bookOpen}
        selectedDate={bookDate}
        variant="pos"
        onClose={() => setBookOpen(false)}
        onBooked={handleBooked}
      />
    </Box>
  );
}

export default TransactionsPage;
