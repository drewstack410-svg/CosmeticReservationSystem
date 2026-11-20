import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link as RouterLink, useNavigate } from 'react-router-dom';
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
import CalendarMonthOutlinedIcon from '@mui/icons-material/CalendarMonthOutlined';
import TodayOutlinedIcon from '@mui/icons-material/TodayOutlined';
import {
  addDays,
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
import { useAuth } from '../contexts/AuthContext';
import { useCompany } from '../contexts/CompanyProvider';
import { collection, onSnapshot } from 'firebase/firestore';
import { db } from '../config/firebase';
import { useAppointmentsRealtime } from '../hooks/useAppointmentsRealtime';
import { fetchAppointments } from '../api/appointments';
import {
  CUSTOMER_ROLE_KEY,
  fetchUser,
  fetchUsers,
  formatUserName,
  isDoctorRole,
  isUserArchived,
} from '../api/users';
import { hasBookableDoctor } from '../utils/doctorAvailability';
import { isCustomerRole } from '../api/roles';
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

function isBookableCalendarDate(date) {
  const tomorrow = startOfDay(addDays(new Date(), 1));
  return !isBefore(startOfDay(date), tomorrow);
}

function formatMoney(amount) {
  const n = Number(amount);
  if (!Number.isFinite(n)) return '₱0';
  return `₱${n.toLocaleString('en-PH', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  })}`;
}

function splitServiceNames(service) {
  return String(service || '')
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean);
}

function Home() {
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const { company } = useCompany();
  const { appointments, loading, error, setAppointments } = useAppointmentsRealtime();
  const [monthCursor, setMonthCursor] = useState(() => startOfMonth(new Date()));
  const [selectedDate, setSelectedDate] = useState(() => new Date());
  const [userProfile, setUserProfile] = useState(null);
  const [bookOpen, setBookOpen] = useState(false);
  const [bookDate, setBookDate] = useState(null);
  const [message, setMessage] = useState('');
  const [users, setUsers] = useState([]);
  const [usersLoading, setUsersLoading] = useState(true);

  useEffect(() => {
    if (!currentUser?.uid) {
      setUserProfile(null);
      return undefined;
    }
    let cancelled = false;
    fetchUser(currentUser.uid)
      .then((profile) => {
        if (!cancelled) setUserProfile(profile);
      })
      .catch(() => {
        if (!cancelled) setUserProfile(null);
      });
    return () => {
      cancelled = true;
    };
  }, [currentUser?.uid]);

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

  const customerMode = Boolean(userProfile) && isCustomerRole(userProfile.role);

  const visibleAppointments = useMemo(() => {
    if (!customerMode) return appointments;
    const uid = currentUser?.uid;
    if (!uid) return [];
    return appointments.filter((row) => String(row.userId || '') === uid);
  }, [appointments, customerMode, currentUser?.uid]);

  const clinicByDay = useMemo(() => {
    const map = new Map();
    appointments.forEach((row) => {
      const key = appointmentDayKey(row);
      if (!key) return;
      map.set(key, (map.get(key) || 0) + 1);
    });
    return map;
  }, [appointments]);

  const byDay = useMemo(() => {
    const map = new Map();
    visibleAppointments.forEach((row) => {
      const key = appointmentDayKey(row);
      if (!key) return;
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(row);
    });
    map.forEach((list, key) => {
      map.set(key, [...list].sort(sortByTime));
    });
    return map;
  }, [visibleAppointments]);

  const calendarDays = useMemo(() => {
    const start = startOfWeek(startOfMonth(monthCursor), { weekStartsOn: 0 });
    const end = endOfWeek(endOfMonth(monthCursor), { weekStartsOn: 0 });
    return eachDayOfInterval({ start, end });
  }, [monthCursor]);

  const selectedKey = format(selectedDate, 'yyyy-MM-dd');
  // Staff/admin always see every reserved client for the day (including Full days).
  // Customers only see their own bookings in the list.
  const selectedAppointments = useMemo(() => {
    if (!customerMode) {
      return [...appointments]
        .filter((row) => appointmentDayKey(row) === selectedKey)
        .sort(sortByTime);
    }
    return byDay.get(selectedKey) || [];
  }, [customerMode, appointments, byDay, selectedKey]);
  const selectedDayCount = clinicByDay.get(selectedKey) || 0;
  const selectedDayFull = isDayFullyBooked(selectedDayCount);

  const todayKey = format(startOfDay(new Date()), 'yyyy-MM-dd');
  const todaysAppointments = byDay.get(todayKey) || [];
  const reservedClientsToday = todaysAppointments.length;
  const todaysTransaction = todaysAppointments
    .filter((row) => String(row.paymentStatus || '').toLowerCase() === 'paid')
    .reduce((sum, row) => sum + (Number(row.totalAmount) || 0), 0);

  const doctors = useMemo(
    () => users.filter((user) => isDoctorRole(user.role) && !isUserArchived(user)),
    [users],
  );
  const selectedDoctorClosed = !hasBookableDoctor(doctors, selectedDate);
  const canBookSelected = customerMode
    && isBookableCalendarDate(selectedDate)
    && !selectedDayFull
    && !selectedDoctorClosed;

  const teamMembersCount = useMemo(
    () => users.filter(
      (user) => (user.role || 'staff') !== CUSTOMER_ROLE_KEY && !isUserArchived(user),
    ).length,
    [users],
  );

  const customerCount = useMemo(
    () => users.filter(
      (user) => (user.role || '') === CUSTOMER_ROLE_KEY && !isUserArchived(user),
    ).length,
    [users],
  );

  const upcomingCount = useMemo(() => {
    const tomorrow = startOfDay(addDays(new Date(), 1));
    return appointments.filter((row) => {
      const at = parseAppointmentDateTime(row);
      return at && at >= tomorrow;
    }).length;
  }, [appointments]);

  const recentAppointments = useMemo(
    () => sortAppointments([...appointments]).slice(0, 8),
    [appointments],
  );

  const topServices = useMemo(() => {
    const counts = new Map();
    appointments.forEach((row) => {
      splitServiceNames(row.service).forEach((name) => {
        counts.set(name, (counts.get(name) || 0) + 1);
      });
    });
    return [...counts.entries()]
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([name, count]) => ({ name, count }));
  }, [appointments]);

  const customerPayload = useMemo(() => {
    if (!userProfile && !currentUser) return null;
    return {
      id: userProfile?.id || userProfile?.uid || currentUser?.uid || '',
      name: formatUserName(userProfile) || currentUser?.displayName || '',
      email: userProfile?.email || currentUser?.email || '',
      phone: userProfile?.phone || '',
      healthQuestionnaire: userProfile?.healthQuestionnaire || null,
    };
  }, [userProfile, currentUser]);

  const openBookingForDate = useCallback((date) => {
    if (!customerMode) return;
    const key = format(date, 'yyyy-MM-dd');
    const dayCount = clinicByDay.get(key) || 0;
    const doctorOpen = hasBookableDoctor(doctors, date);
    if (!isBookableCalendarDate(date) || isDayFullyBooked(dayCount) || !doctorOpen) {
      if (!doctorOpen) {
        setMessage('No doctor is available on this date.');
      } else if (isDayFullyBooked(dayCount)) {
        setMessage(`This day is fully booked (${MAX_CLIENTS_PER_DAY}/${MAX_CLIENTS_PER_DAY}).`);
      } else {
        setMessage('');
      }
      setSelectedDate(date);
      return;
    }
    setSelectedDate(date);
    setBookDate(date);
    setBookOpen(true);
    setMessage('');
  }, [customerMode, clinicByDay, doctors]);

  const handleDayClick = (day) => {
    // Select only — view reserved clients. Use Book / Set appointment to create.
    setSelectedDate(day);
    setMessage('');
  };

  const handleBooked = async () => {
    setMessage('Reservation submitted as pending. An admin or receptionist will approve it.');
    try {
      const data = await fetchAppointments();
      setAppointments(sortAppointments(Array.isArray(data) ? data : []));
    } catch {
      // Realtime listener may still pick it up.
    }
    if (currentUser?.uid) {
      try {
        const profile = await fetchUser(currentUser.uid);
        if (profile) setUserProfile(profile);
      } catch {
        // The saved questionnaire is picked up the next time the profile loads.
      }
    }
  };

  return (
    <Box sx={{ display: 'flex', flexDirection: 'column' }}>
      <Box
        sx={{
          mb: 2,
          px: { xs: 2.5, sm: 3 },
          py: { xs: 2.5, sm: 3 },
          borderRadius: 3,
          bgcolor: '#111111',
          color: '#fff',
          display: 'flex',
          flexDirection: { xs: 'column', sm: 'row' },
          alignItems: { xs: 'flex-start', sm: 'center' },
          justifyContent: 'space-between',
          gap: 2,
        }}
      >
        <Box>
          <Typography
            variant="caption"
            sx={{ letterSpacing: '0.14em', fontWeight: 600, color: 'rgba(255,255,255,0.72)' }}
          >
            {format(new Date(), 'EEEE, MMM d').toUpperCase()}
          </Typography>
          <Typography variant="h4" fontWeight={700} sx={{ mt: 0.75, letterSpacing: '-0.03em' }}>
            Hello, {company.companyName || 'Cosmetic Reservation System'}
          </Typography>
          <Typography variant="body2" sx={{ mt: 0.75, color: 'rgba(255,255,255,0.72)' }}>
            {customerMode
              ? `Book up to ${MAX_CLIENTS_PER_DAY} clients per day. Fully booked days are closed.`
              : reservedClientsToday === 0
                ? 'No visits scheduled today. Review bookings or start a counter sale.'
                : `${reservedClientsToday} visit${reservedClientsToday === 1 ? '' : 's'} scheduled today. Review bookings or start a counter sale.`}
          </Typography>
        </Box>
        {!customerMode ? (
          <Button
            component={RouterLink}
            to="/dashboard/appointments"
            variant="outlined"
            startIcon={<CalendarMonthOutlinedIcon />}
            sx={{
              color: '#fff',
              borderColor: 'rgba(255,255,255,0.28)',
              borderRadius: 2,
              px: 2,
              flexShrink: 0,
              '&:hover': { borderColor: '#fff', bgcolor: 'rgba(255,255,255,0.08)' },
            }}
          >
            Appointments
          </Button>
        ) : null}
      </Box>

      {!customerMode ? (
        <Box
          sx={{
            display: 'grid',
            gridTemplateColumns: { xs: '1fr 1fr', md: 'repeat(5, 1fr)' },
            gap: 1.5,
            mb: 2,
          }}
        >
          {[
            { label: 'Clients', value: usersLoading ? '—' : customerCount },
            { label: 'Clinic members', value: usersLoading ? '—' : teamMembersCount },
            { label: 'Reserved Clients Today', value: loading ? '—' : reservedClientsToday },
            { label: 'Upcoming', value: loading ? '—' : upcomingCount },
            { label: "Today's Total Transaction", value: loading ? '—' : formatMoney(todaysTransaction) },
          ].map((stat) => (
            <Paper
              key={stat.label}
              variant="outlined"
              sx={{
                px: 2,
                py: 1.75,
                borderColor: palette.border,
                bgcolor: palette.paper,
                borderRadius: 2,
              }}
            >
              <Typography variant="h5" fontWeight={700} sx={{ letterSpacing: '-0.03em' }}>
                {stat.value}
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.25 }}>
                {stat.label}
              </Typography>
            </Paper>
          ))}
        </Box>
      ) : null}

      {error ? (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      ) : null}
      {message ? (
        <Alert
          severity={/fully booked|no doctor/i.test(message) ? 'warning' : 'success'}
          sx={{ mb: 2 }}
          onClose={() => setMessage('')}
        >
          {message}
        </Alert>
      ) : null}

      {customerMode && Number(company?.vipFee) > 0 && userProfile?.isVip !== true ? (
        <Paper
          variant="outlined"
          sx={{
            mb: 2,
            px: 2,
            py: 1.75,
            borderRadius: 2,
            borderColor: '#D4A017',
            background: 'linear-gradient(135deg, #1A1A2E 0%, #2D1F0F 100%)',
            display: 'flex',
            alignItems: { xs: 'stretch', sm: 'center' },
            flexDirection: { xs: 'column', sm: 'row' },
            gap: 1.5,
          }}
        >
          <Box sx={{ flex: 1 }}>
            <Typography variant="subtitle2" fontWeight={800} sx={{ color: '#FFC107' }}>
              Become a VIP
            </Typography>
            <Typography variant="body2" sx={{ color: '#CBD5E1', mt: 0.25 }}>
              Join for {formatMoney(company.vipFee)} · ₱100 off bookings and member perks.
            </Typography>
          </Box>
          <Stack direction="row" spacing={1.25} alignItems="center">
            <Typography variant="h6" fontWeight={800} sx={{ color: '#FFC107' }}>
              {formatMoney(company.vipFee)}
            </Typography>
            {customerMode ? (
              <Button
                size="small"
                variant="contained"
                onClick={() => navigate('/dashboard/vip')}
                sx={{
                  bgcolor: '#FFC107',
                  color: '#1A1A2E',
                  fontWeight: 700,
                  '&:hover': { bgcolor: '#FFB300' },
                }}
              >
                Apply
              </Button>
            ) : null}
          </Stack>
        </Paper>
      ) : null}

      <Stack
        direction={{ xs: 'column', lg: 'row' }}
        spacing={2}
        alignItems="stretch"
        sx={{ order: 4, mb: 2 }}
      >
        <Paper
          variant="outlined"
          sx={{
            flex: { lg: '1.2 1 0' },
            width: '100%',
            p: 2,
            borderColor: palette.border,
            bgcolor: palette.paper,
            borderRadius: 2,
          }}
        >
          <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 1.5 }}>
            <IconButton
              aria-label="Previous month"
              onClick={() => setMonthCursor((prev) => addMonths(prev, -1))}
              size="small"
            >
              <ChevronLeftIcon />
            </IconButton>
            <Typography variant="subtitle1" fontWeight={700}>
              {format(monthCursor, 'MMMM yyyy')}
            </Typography>
            <Stack direction="row" spacing={0.5} alignItems="center">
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

          {loading ? (
            <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 0.5 }}>
              {Array.from({ length: 35 }).map((_, index) => (
                <Skeleton key={index} variant="rounded" height={72} />
              ))}
            </Box>
          ) : (
            <Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 0.5 }}>
              {calendarDays.map((day) => {
                const key = format(day, 'yyyy-MM-dd');
                const dayAppointments = byDay.get(key) || [];
                const clinicCount = clinicByDay.get(key) || 0;
                const full = isDayFullyBooked(clinicCount);
                const doctorClosed = !hasBookableDoctor(doctors, day);
                const inMonth = isSameMonth(day, monthCursor);
                const selected = isSameDay(day, selectedDate);
                const isToday = isSameDay(day, new Date());
                const bookable = customerMode && isBookableCalendarDate(day) && !full && !doctorClosed;

                return (
                  <Box
                    key={key}
                    component="button"
                    type="button"
                    onClick={() => handleDayClick(day)}
                    title={
                      doctorClosed
                        ? 'Clinic closed — click to view'
                        : full
                          ? `Fully booked (${MAX_CLIENTS_PER_DAY}/${MAX_CLIENTS_PER_DAY}) — click to view clients`
                          : clinicCount > 0
                            ? `${clinicCount} / ${MAX_CLIENTS_PER_DAY} reserved — click to view`
                            : bookable
                              ? 'Click to view this day, then tap Book to create'
                              : `${clinicCount} / ${MAX_CLIENTS_PER_DAY} reserved — click to view`
                    }
                    sx={{
                      minHeight: 72,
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
                    ) : clinicCount > 0 ? (
                      <Chip
                        size="small"
                        label={customerMode ? `${dayAppointments.length || clinicCount}` : `${clinicCount}/${MAX_CLIENTS_PER_DAY}`}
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
            flex: { lg: '0.8 1 0' },
            width: '100%',
            p: 2,
            borderColor: palette.border,
            bgcolor: palette.paper,
            borderRadius: 2,
            minHeight: 360,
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
                Reserved
                {' · '}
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
                  : !customerMode && !selectedDayFull
                    ? ` · ${selectedDayCount}/${MAX_CLIENTS_PER_DAY} clinic slots`
                    : customerMode && !selectedDayFull
                      ? ` · ${remainingClientSlots(selectedDayCount)} slots left`
                      : ''}
              </Typography>
            </Box>
            {customerMode && isBookableCalendarDate(selectedDate) ? (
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
                    onClick={() => {
                      if (!customerMode) {
                        navigate(`/dashboard/appointments/${row.id}`);
                      }
                    }}
                    sx={{
                      p: 1.5,
                      borderRadius: 2,
                      border: '1px solid',
                      borderColor: palette.border,
                      cursor: customerMode ? 'default' : 'pointer',
                      '&:hover': customerMode ? undefined : {
                        borderColor: 'primary.main',
                        bgcolor: alpha(palette.primary || '#1976d2', 0.04),
                      },
                    }}
                  >
                    <Stack spacing={0.75}>
                      {!customerMode ? (
                        <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={1}>
                          <Typography variant="caption" color="text.secondary" fontWeight={600}>
                            Booking #
                          </Typography>
                          <Typography variant="caption" sx={{ fontFamily: 'monospace', fontWeight: 700 }}>
                            {formatBookingNumber(row)}
                          </Typography>
                        </Stack>
                      ) : null}
                      {!customerMode ? (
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
                      ) : null}
                      <Stack direction="row" justifyContent="space-between" spacing={1}>
                        <Typography variant="caption" color="text.secondary" fontWeight={600}>
                          Date of appointment
                        </Typography>
                        <Typography variant="body2" fontWeight={600}>
                          {row.date || '—'}
                          {row.timeSlot ? ` · ${row.timeSlot}` : ''}
                        </Typography>
                      </Stack>
                      {!customerMode ? (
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
                      ) : null}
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
                      {!customerMode ? (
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
                      ) : null}
                      {!customerMode && discountTag ? (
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

              {customerMode && selectedAppointments.length === 0 && canBookSelected ? (
                <Alert severity="info" sx={{ mt: 1 }}>
                  Tip: select a date to review, then tap Book to set your appointment.
                </Alert>
              ) : null}
            </Stack>
          )}
        </Paper>
      </Stack>

      {!customerMode ? (
        <>
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: { xs: '1fr', md: '1fr 1.4fr' },
              gap: 2,
              mb: 2,
              order: 5,
            }}
          >
            <Paper
              variant="outlined"
              sx={{
                p: 2,
                borderColor: palette.border,
                bgcolor: palette.paper,
                borderRadius: 2,
                order: 2,
              }}
            >
              <Typography variant="subtitle1" fontWeight={700} sx={{ mb: 1.25 }}>
                Recent appointments
              </Typography>
              {loading ? (
                <Stack spacing={1}>
                  {[0, 1, 2, 3].map((item) => (
                    <Skeleton key={item} height={36} />
                  ))}
                </Stack>
              ) : recentAppointments.length === 0 ? (
                <Typography variant="body2" color="text.secondary">
                  No appointments yet.
                </Typography>
              ) : (
                <Stack spacing={1}>
                  {recentAppointments.map((row) => (
                    <Box
                      key={row.id}
                      onClick={() => navigate(`/dashboard/appointments/${row.id}`)}
                      sx={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        gap: 1,
                        py: 0.85,
                        borderBottom: `1px solid ${palette.border}`,
                        cursor: 'pointer',
                        '&:hover': { color: 'primary.main' },
                      }}
                    >
                      <Box sx={{ minWidth: 0 }}>
                        <Typography noWrap fontWeight={700} fontSize="0.875rem">
                          {row.name || '—'}
                        </Typography>
                        <Typography noWrap variant="caption" color="text.secondary">
                          {row.service || '—'} · {row.doctor || '—'}
                        </Typography>
                      </Box>
                      <Typography variant="caption" color="text.secondary" sx={{ whiteSpace: 'nowrap' }}>
                        {row.date || '—'}
                        {row.timeSlot ? ` · ${row.timeSlot}` : ''}
                      </Typography>
                    </Box>
                  ))}
                </Stack>
              )}
            </Paper>

            <Paper
              variant="outlined"
              sx={{
                p: 2,
                borderColor: palette.border,
                bgcolor: palette.paper,
                borderRadius: 2,
                order: 1,
              }}
            >
              <Typography variant="subtitle1" fontWeight={700} sx={{ mb: 1.25 }}>
                Top Services
              </Typography>
              {loading ? (
                <Stack spacing={1}>
                  {[0, 1, 2, 3, 4].map((item) => (
                    <Skeleton key={item} height={28} />
                  ))}
                </Stack>
              ) : topServices.length === 0 ? (
                <Typography variant="body2" color="text.secondary">
                  No services booked yet.
                </Typography>
              ) : (
                <Stack spacing={1}>
                  {topServices.map((service, index) => (
                    <Stack
                      key={service.name}
                      direction="row"
                      alignItems="center"
                      spacing={1}
                      sx={{
                        py: 0.65,
                        borderBottom: index < topServices.length - 1 ? `1px solid ${palette.border}` : 'none',
                      }}
                    >
                      <Typography sx={{ width: 18, fontWeight: 800, fontSize: '0.85rem' }}>
                        {index + 1}
                      </Typography>
                      <Typography noWrap sx={{ flex: 1, fontWeight: 600, fontSize: '0.82rem', minWidth: 0 }}>
                        {service.name}
                      </Typography>
                      <Typography sx={{ fontSize: '0.72rem', color: 'text.secondary', whiteSpace: 'nowrap' }}>
                        {service.count} clients
                      </Typography>
                    </Stack>
                  ))}
                </Stack>
              )}
            </Paper>
          </Box>
        </>
      ) : null}

      <BookAppointmentDialog
        open={bookOpen}
        selectedDate={bookDate}
        customer={customerPayload}
        onClose={() => setBookOpen(false)}
        onBooked={handleBooked}
      />
    </Box>
  );
}

export default Home;
