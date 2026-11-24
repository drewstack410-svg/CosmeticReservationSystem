import { useEffect, useMemo, useState } from 'react';
import PropTypes from 'prop-types';
import {
  Alert,
  Autocomplete,
  Avatar,
  Box,
  Button,
  Checkbox,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControl,
  FormControlLabel,
  FormGroup,
  IconButton,
  InputAdornment,
  InputLabel,
  MenuItem,
  Select,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import CheckCircleIcon from '@mui/icons-material/CheckCircle';
import CloseIcon from '@mui/icons-material/Close';
import MedicalServicesOutlinedIcon from '@mui/icons-material/MedicalServicesOutlined';
import PersonOutlineIcon from '@mui/icons-material/PersonOutline';
import SearchIcon from '@mui/icons-material/Search';
import { format, isBefore, startOfDay } from 'date-fns';
import { fetchAppointments, fetchBookedSlots } from '../../api/appointments';
import { bookCashAppointment, createPosAppointment } from '../../api/payments';
import {
  fetchServices,
  formatServiceAmount,
  getServiceOffer,
} from '../../api/services';
import PosPaymentQrDialog from './PosPaymentQrDialog';
import {
  CUSTOMER_ROLE_KEY,
  fetchDoctors,
  fetchUsers,
  formatDoctorSpecialtiesLabel,
  formatUserName,
  normalizeUserSpecialties,
} from '../../api/users';
import {
  BOOKING_TIME_SLOTS,
  getAvailableSlotsForDate,
  isDateBookable,
} from '../../utils/doctorAvailability';
import {
  doctorMatchesServices,
  doctorMatchesServicesForPos,
  doctorOptionKey,
} from '../../utils/doctorServiceMatch';
import { formatAppointmentAmount } from '../../utils/appointments';
import {
  MAX_CLIENTS_PER_DAY,
  MAX_SERVICES_PER_BOOKING,
  MIN_SERVICES_PER_BOOKING,
  servicesPerReservationLabel,
  isDayFullyBooked,
} from '../../utils/bookingLimits';
import { normalizePaymentMethod } from '../../utils/paymentMethods';
import { applyVipDiscount, VIP_DISCOUNT_AMOUNT } from '../../utils/vipDiscount';
import { palette } from '../../theme/colors';
import BookingConsentSection from '../sections/BookingConsentSection';
import {
  emptyHealthAnswers,
  healthQuestionnaireError,
  healthQuestionnairePayload,
  needsHealthQuestionnaire,
} from '../../utils/bookingConsent';

function formatPosDate(date) {
  if (!(date instanceof Date) || Number.isNaN(date.getTime())) return '';
  return `${date.getMonth() + 1}/${date.getDate()}/${date.getFullYear()}`;
}

function getCustomerPhone(user) {
  if (!user) return '';
  if (user.phone) return String(user.phone).trim();
  if (!Array.isArray(user.addresses)) return '';
  const withPhone = user.addresses.find((address) => address?.phone);
  return String(withPhone?.phone || '').trim();
}

function customerOptionLabel(user) {
  if (!user) return '';
  const name = formatUserName(user);
  const email = String(user.email || '').trim();
  if (name && email && name !== email) return `${name} · ${email}`;
  return name || email || 'Customer';
}

function customerMatchesQuery(user, query) {
  const needle = String(query || '').trim().toLowerCase();
  if (!needle) return true;
  const haystack = [
    formatUserName(user),
    user?.email,
    user?.firstName,
    user?.middleName,
    user?.lastName,
    user?.displayName,
    getCustomerPhone(user),
  ].filter(Boolean).join(' ').toLowerCase();
  return haystack.includes(needle);
}

function BookAppointmentDialog({
  open,
  selectedDate,
  customer,
  variant = 'customer',
  onClose,
  onBooked,
}) {
  const isPos = variant === 'pos';
  const [services, setServices] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [serviceSearch, setServiceSearch] = useState('');
  const [selectedServiceNames, setSelectedServiceNames] = useState([]);
  const [selectedDoctorId, setSelectedDoctorId] = useState('');
  const [timeSlot, setTimeSlot] = useState('');
  const [bookedByDoctor, setBookedByDoctor] = useState({});
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [guestName, setGuestName] = useState('');
  const [guestEmail, setGuestEmail] = useState('');
  const [guestPhone, setGuestPhone] = useState('');
  const [paymentChannel, setPaymentChannel] = useState('cash'); // cash | online
  const [qrOpen, setQrOpen] = useState(false);
  const [isVip, setIsVip] = useState(false);
  const [matchedCustomerId, setMatchedCustomerId] = useState('');
  const [selectedCustomer, setSelectedCustomer] = useState(null);
  const [customerSearch, setCustomerSearch] = useState('');
  const [customers, setCustomers] = useState([]);
  const [dayBookingCount, setDayBookingCount] = useState(0);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const [healthAnswers, setHealthAnswers] = useState(emptyHealthAnswers);

  const dateLabel = selectedDate
    ? format(selectedDate, 'EEEE, MMM d, yyyy')
    : '';
  const dateKey = formatPosDate(selectedDate);
  const dayFullyBooked = isDayFullyBooked(dayBookingCount);

  const selectedServices = useMemo(
    () => services.filter((service) => selectedServiceNames.includes(service.name)),
    [services, selectedServiceNames],
  );

  const filteredServices = useMemo(() => {
    const query = serviceSearch.trim().toLowerCase();
    if (!query) return services;
    return services.filter((service) => {
      const haystack = [
        service.name,
        service.specialty,
        service.description,
      ].filter(Boolean).join(' ').toLowerCase();
      return haystack.includes(query);
    });
  }, [services, serviceSearch]);

  const matchedDoctors = useMemo(
    () => doctors.filter((doctor) => (
      isPos
        ? doctorMatchesServicesForPos(doctor, selectedServices)
        : doctorMatchesServices(doctor, selectedServices)
    )),
    [isPos, doctors, selectedServices],
  );

  /** POS: specialists who cover the services and are open on the selected date. */
  const availableMatchedDoctors = useMemo(() => {
    if (!isPos || !selectedDate) return matchedDoctors;
    return matchedDoctors.filter((doctor) => {
      if (!isDateBookable(doctor.availability, selectedDate)) return false;
      const slots = getAvailableSlotsForDate(
        doctor.availability,
        selectedDate,
        BOOKING_TIME_SLOTS,
      );
      const booked = bookedByDoctor[doctor.name] || [];
      return slots.some((slot) => !booked.includes(slot));
    });
  }, [isPos, selectedDate, matchedDoctors, bookedByDoctor]);

  const selectedDoctor = useMemo(
    () => availableMatchedDoctors.find((doctor) => doctorOptionKey(doctor) === selectedDoctorId)
      || matchedDoctors.find((doctor) => doctorOptionKey(doctor) === selectedDoctorId)
      || null,
    [availableMatchedDoctors, matchedDoctors, selectedDoctorId],
  );

  const openSlots = useMemo(() => {
    if (!selectedDate) return [];

    // Walk-in: slots for the receptionist-chosen specialist only.
    if (isPos) {
      if (!selectedDoctor) return [];
      if (!isDateBookable(selectedDoctor.availability, selectedDate)) return [];
      const slots = getAvailableSlotsForDate(
        selectedDoctor.availability,
        selectedDate,
        BOOKING_TIME_SLOTS,
      );
      const booked = bookedByDoctor[selectedDoctor.name] || [];
      return slots.filter((slot) => !booked.includes(slot));
    }

    // Reserved: customer picks time across specialty-matched doctors; staff assigns later.
    const open = new Set();
    matchedDoctors.forEach((doctor) => {
      if (!isDateBookable(doctor.availability, selectedDate)) return;
      const slots = getAvailableSlotsForDate(
        doctor.availability,
        selectedDate,
        BOOKING_TIME_SLOTS,
      );
      const booked = bookedByDoctor[doctor.name] || [];
      slots.forEach((slot) => {
        if (!booked.includes(slot)) open.add(slot);
      });
    });
    return BOOKING_TIME_SLOTS.filter((slot) => open.has(slot));
  }, [isPos, selectedDate, selectedDoctor, matchedDoctors, bookedByDoctor]);

  const subtotalAmount = useMemo(
    () => selectedServices.reduce((sum, service) => sum + getServiceOffer(service).salePrice, 0),
    [selectedServices],
  );

  const pricing = useMemo(
    () => applyVipDiscount(subtotalAmount, isPos && isVip),
    [subtotalAmount, isPos, isVip],
  );

  const totalAmount = pricing.totalAmount;

  const isPastDate = selectedDate
    ? isBefore(startOfDay(selectedDate), startOfDay(new Date()))
    : true;

  useEffect(() => {
    if (!open) return undefined;
    let cancelled = false;
    setLoading(true);
    setError('');
    setServiceSearch('');
    setSelectedServiceNames([]);
    setSelectedDoctorId('');
    setTimeSlot('');
    setBookedByDoctor({});
    setPaymentChannel('cash');
    setQrOpen(false);
    setIsVip(false);
    setMatchedCustomerId('');
    setSelectedCustomer(null);
    setCustomerSearch('');
    setGuestName(customer?.name || '');
    setGuestEmail(customer?.email || '');
    setGuestPhone(customer?.phone || '');
    setTermsAccepted(false);
    setHealthAnswers(emptyHealthAnswers());

    const loaders = [fetchServices(), fetchDoctors()];
    if (isPos) {
      loaders.push(fetchUsers().catch(() => []));
    }

    Promise.all(loaders)
      .then(([servicesData, doctorsData, usersData]) => {
        if (cancelled) return;
        const activeServices = (Array.isArray(servicesData) ? servicesData : [])
          .filter((service) => service?.active !== false && service?.name);
        setServices(activeServices);
        setDoctors(Array.isArray(doctorsData) ? doctorsData : []);
        if (isPos) {
          const customerList = (Array.isArray(usersData) ? usersData : [])
            .filter((user) => (user.role || CUSTOMER_ROLE_KEY) === CUSTOMER_ROLE_KEY);
          setCustomers(customerList);
        }
      })
      .catch((err) => {
        if (!cancelled) setError(err.message || 'Failed to load booking options');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [open, selectedDate, customer?.name, customer?.email, customer?.phone, isPos]);

  useEffect(() => {
    if (!isPos || !open) return;
    if (selectedCustomer?.id) {
      setMatchedCustomerId(selectedCustomer.id);
      return;
    }
    const email = guestEmail.trim().toLowerCase();
    if (!email) {
      setMatchedCustomerId('');
      return;
    }
    const match = customers.find(
      (user) => String(user.email || '').trim().toLowerCase() === email,
    );
    if (!match) {
      setMatchedCustomerId('');
      return;
    }

    setMatchedCustomerId(match.id || '');
    setSelectedCustomer(match);
    setIsVip(match.isVip === true);
    setGuestName((current) => current.trim() || formatUserName(match));
    const phone = getCustomerPhone(match);
    if (phone) {
      setGuestPhone((current) => current.trim() || phone);
    }
  }, [isPos, open, guestEmail, customers, selectedCustomer]);

  const filteredCustomers = useMemo(
    () => customers.filter((user) => customerMatchesQuery(user, customerSearch)),
    [customers, customerSearch],
  );

  const applySelectedCustomer = (user) => {
    if (!user) {
      setSelectedCustomer(null);
      setMatchedCustomerId('');
      setCustomerSearch('');
      return;
    }
    setSelectedCustomer(user);
    setMatchedCustomerId(user.id || '');
    setGuestName(formatUserName(user));
    setGuestEmail(String(user.email || '').trim());
    setGuestPhone(getCustomerPhone(user));
    setIsVip(user.isVip === true);
    setCustomerSearch(customerOptionLabel(user));
  };

  useEffect(() => {
    if (!open || !dateKey) {
      setDayBookingCount(0);
      return undefined;
    }

    let cancelled = false;
    fetchAppointments()
      .then((rows) => {
        if (cancelled) return;
        const count = (Array.isArray(rows) ? rows : []).filter(
          (row) => String(row.date || '').trim() === dateKey,
        ).length;
        setDayBookingCount(count);
      })
      .catch(() => {
        if (!cancelled) setDayBookingCount(0);
      });

    return () => {
      cancelled = true;
    };
  }, [open, dateKey]);

  useEffect(() => {
    if (!selectedDoctorId) return;
    const pool = isPos ? availableMatchedDoctors : matchedDoctors;
    if (!pool.some((doctor) => doctorOptionKey(doctor) === selectedDoctorId)) {
      setSelectedDoctorId('');
      setTimeSlot('');
    }
  }, [isPos, availableMatchedDoctors, matchedDoctors, selectedDoctorId]);

  // POS: auto-select when the selected services resolve to a single available specialist
  // (including services with an assigned doctor).
  useEffect(() => {
    if (!isPos || selectedDoctorId || availableMatchedDoctors.length !== 1) return;
    setSelectedDoctorId(doctorOptionKey(availableMatchedDoctors[0]));
  }, [isPos, selectedDoctorId, availableMatchedDoctors]);

  useEffect(() => {
    if (!open || !dateKey || !matchedDoctors.length) {
      setBookedByDoctor({});
      return undefined;
    }

    let cancelled = false;
    setLoadingSlots(true);

    Promise.all(
      matchedDoctors.map(async (doctor) => {
        const slots = await fetchBookedSlots({ doctor: doctor.name, date: dateKey });
        return [doctor.name, Array.isArray(slots) ? slots : []];
      }),
    )
      .then((entries) => {
        if (cancelled) return;
        setBookedByDoctor(Object.fromEntries(entries));
        setTimeSlot((current) => {
          if (!current) return '';
          if (isPos && selectedDoctor) {
            const booked = (entries.find(([name]) => name === selectedDoctor.name) || [])[1] || [];
            return booked.includes(current) ? '' : current;
          }
          const stillOpen = entries.some(([, slots]) => !slots.includes(current));
          return stillOpen ? current : '';
        });
      })
      .catch(() => {
        if (!cancelled) setBookedByDoctor({});
      })
      .finally(() => {
        if (!cancelled) setLoadingSlots(false);
      });

    return () => {
      cancelled = true;
    };
  }, [open, dateKey, matchedDoctors, isPos, selectedDoctor]);

  const toggleService = (name) => {
    setSelectedServiceNames((current) => {
      if (current.includes(name)) {
        return current.filter((item) => item !== name);
      }
      setError('');
      if (MAX_SERVICES_PER_BOOKING <= 1) {
        return [name];
      }
      if (current.length >= MAX_SERVICES_PER_BOOKING) {
        setError(`You can select up to ${MAX_SERVICES_PER_BOOKING} services per booking.`);
        return current;
      }
      return [...current, name];
    });
    setSelectedDoctorId('');
    setTimeSlot('');
  };

  const handleSubmit = async () => {
    setError('');
    if (isPastDate) {
      setError('Please choose a future date.');
      return;
    }
    if (dayFullyBooked) {
      setError(`This day is fully booked (max ${MAX_CLIENTS_PER_DAY} clients). Pick another date.`);
      return;
    }
    if (
      selectedServices.length < MIN_SERVICES_PER_BOOKING
      || selectedServices.length > MAX_SERVICES_PER_BOOKING
      || !timeSlot
    ) {
      setError(
        MIN_SERVICES_PER_BOOKING === MAX_SERVICES_PER_BOOKING
          ? 'Select 1 service and a time slot.'
          : `Select ${MIN_SERVICES_PER_BOOKING}–${MAX_SERVICES_PER_BOOKING} services and a time slot.`,
      );
      return;
    }
    if (isPos && !selectedDoctor?.name) {
      setError('Select an available specialist for this walk-in.');
      return;
    }
    if (!termsAccepted) {
      setError('Accept the waiver and clinic policy before booking.');
      return;
    }
    const questionnaireError = showQuestionnaire ? healthQuestionnaireError(healthAnswers) : '';
    if (questionnaireError) {
      setError(questionnaireError);
      return;
    }

    const name = isPos ? guestName.trim() : String(customer?.name || '').trim();
    const email = isPos ? guestEmail.trim() : String(customer?.email || '').trim();

    if (!email || !name) {
      setError(isPos
        ? 'Enter the client name and email.'
        : 'Your profile is missing name or email. Update your profile first.');
      return;
    }

    if (isPos && paymentChannel === 'online') {
      setQrOpen(true);
      return;
    }

    await completePosOrReservation({
      paymentMethod: 'cash',
      paymentStatus: isPos ? 'paid' : 'pending',
    });
  };

  const completePosOrReservation = async ({
    paymentMethod: methodValue = 'cash',
    paymentStatus = 'pending',
  } = {}) => {
    const name = isPos ? guestName.trim() : String(customer?.name || '').trim();
    const email = isPos ? guestEmail.trim() : String(customer?.email || '').trim();
    const phone = isPos ? guestPhone.trim() : String(customer?.phone || '').trim();
    const method = normalizePaymentMethod(methodValue) || 'cash';

    setSaving(true);
    setError('');
    try {
      const payload = {
        // Reserved: staff assigns specialist later. Walk-in: receptionist picks now.
        doctor: isPos ? selectedDoctor.name : '',
        date: dateKey,
        timeSlot,
        service: selectedServices.map((service) => service.name).join(', '),
        email,
        name,
        phone,
        totalAmount: isPos ? totalAmount : subtotalAmount,
        waiverAccepted: termsAccepted,
        policyAccepted: termsAccepted,
        ...(showQuestionnaire
          ? { healthQuestionnaire: healthQuestionnairePayload(healthAnswers) }
          : {}),
      };

      const result = isPos
        ? await createPosAppointment({
            ...payload,
            customerUserId: matchedCustomerId || undefined,
            paymentMethod: method,
            paymentStatus,
            confirmed: true,
            isVip,
          })
        : await bookCashAppointment(payload);

      setQrOpen(false);
      onBooked?.(result);
      onClose?.();
    } catch (err) {
      setError(err.message || (isPos ? 'Failed to complete sale' : 'Failed to submit reservation'));
    } finally {
      setSaving(false);
    }
  };

  const consentSubject = isPos ? selectedCustomer : customer;
  const showQuestionnaire = needsHealthQuestionnaire(consentSubject);
  const consentReady = termsAccepted
    && (!showQuestionnaire || !healthQuestionnaireError(healthAnswers));

  const canSubmit = Boolean(
    !saving
    && !loading
    && !isPastDate
    && !dayFullyBooked
    && selectedServices.length >= MIN_SERVICES_PER_BOOKING
    && selectedServices.length <= MAX_SERVICES_PER_BOOKING
    && timeSlot
    && (isPos ? Boolean(selectedDoctor) && guestName.trim() && guestEmail.trim() : true)
    && consentReady,
  );

  const customerForm = (
    <Stack spacing={2.25}>
      {error ? <Alert severity="error">{error}</Alert> : null}
      {isPastDate ? (
        <Alert severity="warning">
          Past dates cannot be booked. Pick today or a later date on the calendar.
        </Alert>
      ) : null}
      {dayFullyBooked ? (
        <Alert severity="warning">
          This day is fully booked (max {MAX_CLIENTS_PER_DAY} clients). Pick another date.
        </Alert>
      ) : null}

      <Alert severity="info">
        Pick services and a time. A specialist will be assigned by clinic staff
        based on specialties and availability when they approve your reservation.
      </Alert>

      <Box>
        <Typography variant="subtitle2" fontWeight={700} gutterBottom>
          Services
          {' '}
          <Typography component="span" variant="caption" color="text.secondary">
            ({servicesPerReservationLabel()})
          </Typography>
        </Typography>
        {services.length === 0 ? (
          <Typography variant="body2" color="text.secondary">
            No services available right now.
          </Typography>
        ) : (
          <FormGroup>
            {services.map((service) => {
              const offer = getServiceOffer(service);
              return (
              <FormControlLabel
                key={service.id || service.name}
                control={(
                  <Checkbox
                    size="small"
                    checked={selectedServiceNames.includes(service.name)}
                    onChange={() => toggleService(service.name)}
                    disabled={
                      saving
                      || isPastDate
                      || (
                        MAX_SERVICES_PER_BOOKING > 1
                        && !selectedServiceNames.includes(service.name)
                        && selectedServiceNames.length >= MAX_SERVICES_PER_BOOKING
                      )
                    }
                  />
                )}
                label={(
                  <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
                    <Typography variant="body2">{service.name}</Typography>
                    {offer.promoType ? (
                      <Chip
                        size="small"
                        color="primary"
                        label={offer.promoType}
                      />
                    ) : null}
                    {offer.promoPrice != null ? (
                      <Typography variant="caption" color="text.secondary" sx={{ textDecoration: 'line-through' }}>
                        ₱{formatServiceAmount(offer.regularPrice)}
                      </Typography>
                    ) : null}
                    <Chip
                      size="small"
                      label={`₱${formatServiceAmount(offer.salePrice)}`}
                      variant="outlined"
                    />
                  </Stack>
                )}
              />
              );
            })}
          </FormGroup>
        )}
        {selectedServices.length > 0 && matchedDoctors.length === 0 ? (
          <Typography variant="caption" color="error" sx={{ mt: 1, display: 'block' }}>
            No specialist currently covers all selected services.
          </Typography>
        ) : null}
      </Box>

      <FormControl
        fullWidth
        size="small"
        disabled={saving || isPastDate || !selectedServices.length || loadingSlots}
      >
        <InputLabel id="book-time-label">Time slot</InputLabel>
        <Select
          labelId="book-time-label"
          label="Time slot"
          value={timeSlot}
          onChange={(event) => setTimeSlot(event.target.value)}
        >
          {loadingSlots ? (
            <MenuItem value="" disabled>Loading slots…</MenuItem>
          ) : openSlots.length === 0 ? (
            <MenuItem value="" disabled>
              No available times for this date
            </MenuItem>
          ) : (
            openSlots.map((slot) => (
              <MenuItem key={slot} value={slot}>{slot}</MenuItem>
            ))
          )}
        </Select>
      </FormControl>

      <Box
        sx={{
          p: 1.5,
          borderRadius: 1.5,
          border: `1px solid ${palette.border}`,
          bgcolor: palette.backgroundAlt,
        }}
      >
        <Typography variant="caption" color="text.secondary" display="block">
          Estimated total (payment recorded at Point of Sale after approval)
        </Typography>
        <Typography variant="h6" fontWeight={700}>
          {formatAppointmentAmount(totalAmount)}
        </Typography>
      </Box>

      <BookingConsentSection
        accepted={termsAccepted}
        onAcceptedChange={setTermsAccepted}
        showQuestionnaire={showQuestionnaire}
        answers={healthAnswers}
        disabled={saving}
        onAnswerChange={(id, next) => {
          setHealthAnswers((current) => ({ ...current, [id]: next }));
        }}
      />
    </Stack>
  );

  const posForm = (
    <Box
      sx={{
        display: 'flex',
        flexDirection: { xs: 'column', md: 'row' },
        gap: 2,
        flex: 1,
        minHeight: 0,
        height: '100%',
        alignItems: 'stretch',
      }}
    >
      <Box sx={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 1.25 }}>
        {error ? <Alert severity="error" sx={{ py: 0.5 }}>{error}</Alert> : null}
        {isPastDate ? (
          <Alert severity="warning" sx={{ py: 0.5 }}>Past dates cannot be booked.</Alert>
        ) : null}
        {dayFullyBooked ? (
          <Alert severity="warning" sx={{ py: 0.5 }}>
            This day is fully booked (max {MAX_CLIENTS_PER_DAY} clients).
          </Alert>
        ) : null}

        <Stack direction="row" spacing={1} alignItems="center" justifyContent="space-between">
          <Box>
            <Typography variant="subtitle2" fontWeight={700}>Services</Typography>
            <Typography variant="caption" color="text.secondary">
              {servicesPerReservationLabel()}
              {' · '}
              {selectedServiceNames.length}/{MAX_SERVICES_PER_BOOKING} selected
            </Typography>
          </Box>
          <TextField
            size="small"
            placeholder="Search…"
            value={serviceSearch}
            onChange={(event) => setServiceSearch(event.target.value)}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <SearchIcon fontSize="small" />
                </InputAdornment>
              ),
            }}
            sx={{
              width: { xs: 160, sm: 220 },
              bgcolor: palette.paper,
              '& .MuiOutlinedInput-root': { borderRadius: 2 },
            }}
          />
        </Stack>

        {services.length === 0 || filteredServices.length === 0 ? (
          <Box
            sx={{
              flex: 1,
              display: 'grid',
              placeItems: 'center',
              borderRadius: 2,
              border: `1px dashed ${palette.border}`,
              bgcolor: palette.paper,
              py: 6,
            }}
          >
            <Typography color="text.secondary">
              {services.length === 0 ? 'No services available.' : 'No matches.'}
            </Typography>
          </Box>
        ) : (
          <Box
            sx={{
              display: 'grid',
              gridTemplateColumns: {
                xs: 'repeat(2, 1fr)',
                sm: 'repeat(3, 1fr)',
                md: 'repeat(4, 1fr)',
                lg: 'repeat(5, 1fr)',
                xl: 'repeat(6, 1fr)',
              },
              gap: 1.25,
              alignContent: 'start',
              overflow: 'auto',
              flex: 1,
              maxHeight: { md: 'calc(100vh - 160px)' },
              pr: 0.5,
            }}
          >
            {filteredServices.map((service) => {
              const offer = getServiceOffer(service);
              const selected = selectedServiceNames.includes(service.name);
              const atLimit = MAX_SERVICES_PER_BOOKING > 1
                && !selected
                && selectedServiceNames.length >= MAX_SERVICES_PER_BOOKING;
              const disabledCard = saving || isPastDate || atLimit;
              return (
                <Box
                  key={service.id || service.name}
                  component="button"
                  type="button"
                  disabled={disabledCard}
                  onClick={() => toggleService(service.name)}
                  sx={{
                    position: 'relative',
                    textAlign: 'left',
                    cursor: disabledCard ? 'not-allowed' : 'pointer',
                    border: `2px solid ${selected ? palette.primary : palette.border}`,
                    bgcolor: selected ? `${palette.primary}12` : palette.paper,
                    borderRadius: 2,
                    p: 0,
                    overflow: 'hidden',
                    minHeight: 150,
                    display: 'flex',
                    flexDirection: 'column',
                    opacity: disabledCard ? 0.55 : 1,
                    '&:hover': disabledCard ? undefined : { borderColor: palette.primary },
                  }}
                >
                  {service.imageUrl ? (
                    <Box
                      component="img"
                      src={service.imageUrl}
                      alt=""
                      sx={{
                        width: '100%',
                        height: 72,
                        objectFit: 'cover',
                        display: 'block',
                        bgcolor: palette.backgroundAlt,
                      }}
                    />
                  ) : (
                    <Box
                      sx={{
                        height: 72,
                        display: 'grid',
                        placeItems: 'center',
                        bgcolor: palette.backgroundAlt,
                        color: palette.primary,
                      }}
                    >
                      <MedicalServicesOutlinedIcon sx={{ fontSize: 28, opacity: 0.7 }} />
                    </Box>
                  )}

                  {selected ? (
                    <CheckCircleIcon
                      sx={{
                        position: 'absolute',
                        top: 6,
                        right: 6,
                        fontSize: 20,
                        color: palette.primary,
                        bgcolor: palette.paper,
                        borderRadius: '50%',
                      }}
                    />
                  ) : null}

                  <Box sx={{ p: 1, display: 'flex', flexDirection: 'column', gap: 0.35, flex: 1 }}>
                    <Typography
                      variant="body2"
                      fontWeight={700}
                      sx={{
                        lineHeight: 1.2,
                        display: '-webkit-box',
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: 'vertical',
                        overflow: 'hidden',
                      }}
                    >
                      {service.name}
                    </Typography>
                    <Stack spacing={0.15} sx={{ mt: 'auto' }}>
                      {offer.promoType ? (
                        <Typography variant="caption" fontWeight={700} sx={{ color: palette.primary, lineHeight: 1.2 }}>
                          {offer.promoType}
                        </Typography>
                      ) : null}
                      {offer.promoPrice != null ? (
                        <Typography variant="caption" color="text.secondary" sx={{ textDecoration: 'line-through', lineHeight: 1.2 }}>
                          ₱{formatServiceAmount(offer.regularPrice)}
                        </Typography>
                      ) : null}
                      <Typography variant="subtitle2" fontWeight={800} sx={{ color: palette.primary, lineHeight: 1.2 }}>
                        ₱{formatServiceAmount(offer.salePrice)}
                      </Typography>
                    </Stack>
                  </Box>
                </Box>
              );
            })}
          </Box>
        )}

        {selectedServices.length > 0 && matchedDoctors.length === 0 ? (
          <Alert severity="error" sx={{ py: 0.5 }}>No specialist covers all selected services.</Alert>
        ) : null}
      </Box>

      <Box
        sx={{
          width: { xs: '100%', md: 320 },
          flexShrink: 0,
          display: 'flex',
          flexDirection: 'column',
          borderRadius: 2,
          border: `1px solid ${palette.border}`,
          bgcolor: palette.paper,
          overflow: 'hidden',
          alignSelf: 'stretch',
          minHeight: { xs: 420, md: '100%' },
        }}
      >
        <Box sx={{ px: 2, py: 1.25, borderBottom: `1px solid ${palette.border}` }}>
          <Typography variant="subtitle2" fontWeight={700}>Sale</Typography>
          <Typography variant="caption" color="text.secondary">{dateLabel || '—'}</Typography>
        </Box>

        <Stack spacing={1.5} sx={{ flex: 1, overflow: 'auto', px: 2, py: 1.5 }}>
          <Autocomplete
            size="small"
            options={filteredCustomers}
            value={selectedCustomer}
            inputValue={customerSearch}
            onInputChange={(_event, value, reason) => {
              if (reason === 'reset') return;
              setCustomerSearch(value);
              if (reason === 'input' && selectedCustomer) {
                setSelectedCustomer(null);
                setMatchedCustomerId('');
              }
            }}
            onChange={(_event, value) => applySelectedCustomer(value)}
            getOptionLabel={customerOptionLabel}
            isOptionEqualToValue={(option, value) => option?.id === value?.id}
            filterOptions={(options) => options}
            disabled={saving || isPastDate || loading}
            clearOnBlur={false}
            handleHomeEndKeys
            noOptionsText={customerSearch.trim() ? 'No matching customers' : 'No customers found'}
            renderOption={(props, option) => (
              <Box component="li" {...props} key={option.id || option.email}>
                <Stack spacing={0.15} sx={{ py: 0.25, minWidth: 0 }}>
                  <Stack direction="row" spacing={0.75} alignItems="center">
                    <Typography variant="body2" fontWeight={700} noWrap>
                      {formatUserName(option)}
                    </Typography>
                    {option.isVip === true ? (
                      <Chip label="VIP" size="small" color="warning" sx={{ height: 18, fontSize: '0.65rem' }} />
                    ) : null}
                  </Stack>
                  <Typography variant="caption" color="text.secondary" noWrap>
                    {option.email || '—'}
                    {getCustomerPhone(option) ? ` · ${getCustomerPhone(option)}` : ''}
                  </Typography>
                </Stack>
              </Box>
            )}
            renderInput={(params) => (
              <TextField
                {...params}
                label="Find customer"
                placeholder="Search name, email, or phone"
                InputProps={{
                  ...params.InputProps,
                  startAdornment: (
                    <>
                      <InputAdornment position="start">
                        <SearchIcon fontSize="small" color="action" />
                      </InputAdornment>
                      {params.InputProps.startAdornment}
                    </>
                  ),
                }}
              />
            )}
          />
          <Typography variant="caption" color="text.secondary">
            {selectedCustomer
              ? `Linked customer${selectedCustomer.isVip === true ? ' · VIP' : ''} · clear to switch to walk-in`
              : 'Search a registered customer, or type walk-in details below'}
          </Typography>
          <TextField
            size="small"
            label="Name"
            value={guestName}
            onChange={(event) => {
              setGuestName(event.target.value);
              if (selectedCustomer) {
                setSelectedCustomer(null);
                setMatchedCustomerId('');
                setCustomerSearch('');
              }
            }}
            disabled={saving || isPastDate}
            required
            fullWidth
          />
          <TextField
            size="small"
            label="Email"
            type="email"
            value={guestEmail}
            onChange={(event) => {
              setGuestEmail(event.target.value);
              if (selectedCustomer) {
                setSelectedCustomer(null);
                setCustomerSearch('');
              }
            }}
            disabled={saving || isPastDate}
            required
            fullWidth
          />
          <TextField
            size="small"
            label="Phone"
            value={guestPhone}
            onChange={(event) => {
              setGuestPhone(event.target.value);
              if (selectedCustomer) {
                setSelectedCustomer(null);
                setMatchedCustomerId('');
                setCustomerSearch('');
              }
            }}
            disabled={saving || isPastDate}
            fullWidth
          />

          <Box>
            <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 0.75 }}>
              Items ({selectedServices.length})
            </Typography>
            {selectedServices.length === 0 ? (
              <Typography variant="body2" color="text.secondary">None selected</Typography>
            ) : (
              <Stack spacing={0.5}>
                {selectedServices.map((service) => {
                  const offer = getServiceOffer(service);
                  return (
                  <Stack
                    key={service.id || service.name}
                    direction="row"
                    justifyContent="space-between"
                    spacing={1}
                    sx={{ py: 0.5, borderBottom: `1px solid ${palette.border}` }}
                  >
                    <Box sx={{ minWidth: 0 }}>
                      <Typography variant="body2" noWrap>{service.name}</Typography>
                      {offer.promoType ? (
                        <Typography variant="caption" color="primary" fontWeight={700} noWrap>
                          {offer.promoType}
                        </Typography>
                      ) : null}
                    </Box>
                    <Stack alignItems="flex-end" spacing={0}>
                      {offer.promoPrice != null ? (
                        <Typography variant="caption" color="text.secondary" sx={{ textDecoration: 'line-through', whiteSpace: 'nowrap' }}>
                          ₱{formatServiceAmount(offer.regularPrice)}
                        </Typography>
                      ) : null}
                      <Typography variant="body2" fontWeight={700} sx={{ whiteSpace: 'nowrap' }}>
                        ₱{formatServiceAmount(offer.salePrice)}
                      </Typography>
                    </Stack>
                  </Stack>
                  );
                })}
              </Stack>
            )}
          </Box>

          <FormControl
            fullWidth
            size="small"
            disabled={saving || isPastDate || !selectedServices.length}
          >
            <InputLabel id="pos-specialist-label">Specialist</InputLabel>
            <Select
              labelId="pos-specialist-label"
              label="Specialist"
              value={selectedDoctorId}
              onChange={(event) => {
                setSelectedDoctorId(event.target.value);
                setTimeSlot('');
              }}
            >
              {availableMatchedDoctors.length === 0 ? (
                <MenuItem value="" disabled>
                  {!selectedServices.length
                    ? 'Select services first'
                    : matchedDoctors.length === 0
                      ? 'No specialist assigned/covers these services'
                      : 'No specialist available on this date'}
                </MenuItem>
              ) : (
                availableMatchedDoctors.map((doctor) => (
                  <MenuItem key={doctorOptionKey(doctor)} value={doctorOptionKey(doctor)}>
                    {doctor.name}
                    {formatDoctorSpecialtiesLabel(doctor)
                      ? ` · ${formatDoctorSpecialtiesLabel(doctor)}`
                      : ''}
                  </MenuItem>
                ))
              )}
            </Select>
          </FormControl>

          <FormControl
            fullWidth
            size="small"
            disabled={saving || isPastDate || !selectedDoctor || loadingSlots}
          >
            <InputLabel id="pos-time-label">Time</InputLabel>
            <Select
              labelId="pos-time-label"
              label="Time"
              value={timeSlot}
              onChange={(event) => setTimeSlot(event.target.value)}
            >
              {loadingSlots ? (
                <MenuItem value="" disabled>Loading…</MenuItem>
              ) : openSlots.length === 0 ? (
                <MenuItem value="" disabled>
                  {!selectedDoctor ? 'Select a specialist first' : 'No times available'}
                </MenuItem>
              ) : (
                openSlots.map((slot) => (
                  <MenuItem key={slot} value={slot}>{slot}</MenuItem>
                ))
              )}
            </Select>
          </FormControl>

          {selectedDoctor ? (
            <Box
              sx={{
                p: 1.25,
                borderRadius: 2,
                border: `1px solid ${palette.border}`,
                bgcolor: palette.backgroundAlt,
              }}
            >
              <Stack direction="row" spacing={1.25} alignItems="flex-start">
                <Avatar
                  src={selectedDoctor.imageUrl || selectedDoctor.photoURL || ''}
                  alt={selectedDoctor.name || 'Specialist'}
                  sx={{ width: 48, height: 48, bgcolor: palette.primary }}
                >
                  <PersonOutlineIcon />
                </Avatar>
                <Box sx={{ minWidth: 0, flex: 1 }}>
                  <Typography variant="body2" fontWeight={700} noWrap>
                    {selectedDoctor.name || 'Specialist'}
                  </Typography>
                  {formatDoctorSpecialtiesLabel(selectedDoctor) ? (
                    <Stack direction="row" spacing={0.5} flexWrap="wrap" useFlexGap sx={{ mt: 0.5 }}>
                      {normalizeUserSpecialties(selectedDoctor).map((specialty) => (
                        <Chip
                          key={specialty}
                          size="small"
                          label={specialty}
                          variant="outlined"
                          sx={{ height: 22, fontSize: '0.7rem' }}
                        />
                      ))}
                    </Stack>
                  ) : selectedDoctor.specialty ? (
                    <Typography variant="caption" color="text.secondary" display="block">
                      {selectedDoctor.specialty}
                    </Typography>
                  ) : null}
                </Box>
              </Stack>
            </Box>
          ) : null}

          <Box>
            <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 0.75 }}>
              Customer type
            </Typography>
            <Stack direction="row" spacing={1}>
              <Button
                fullWidth
                size="small"
                variant={!isVip ? 'contained' : 'outlined'}
                disabled={saving || isPastDate}
                onClick={() => setIsVip(false)}
                sx={{ textTransform: 'none', fontWeight: 700 }}
              >
                Non-VIP
              </Button>
              <Button
                fullWidth
                size="small"
                variant={isVip ? 'contained' : 'outlined'}
                color="warning"
                disabled={saving || isPastDate}
                onClick={() => setIsVip(true)}
                sx={{ textTransform: 'none', fontWeight: 700 }}
              >
                VIP (−₱{VIP_DISCOUNT_AMOUNT})
              </Button>
            </Stack>
            {matchedCustomerId ? (
              <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 0.75 }}>
                Matched registered customer{isVip ? ' · VIP profile' : ''}
              </Typography>
            ) : null}
          </Box>

          <Box>
            <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 0.75 }}>
              Payment
            </Typography>
            <Stack direction="row" spacing={1}>
              <Button
                fullWidth
                size="small"
                variant={paymentChannel === 'cash' ? 'contained' : 'outlined'}
                disabled={saving || isPastDate}
                onClick={() => setPaymentChannel('cash')}
                sx={{ textTransform: 'none', fontWeight: 700 }}
              >
                Cash
              </Button>
              <Button
                fullWidth
                size="small"
                variant={paymentChannel === 'online' ? 'contained' : 'outlined'}
                disabled={saving || isPastDate}
                onClick={() => setPaymentChannel('online')}
                sx={{ textTransform: 'none', fontWeight: 700 }}
              >
                Online
              </Button>
            </Stack>
            <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 0.75 }}>
              {paymentChannel === 'online'
                ? 'Opens a PayMongo QR Ph window (same as mobile). Client pays the full amount.'
                : 'Collect the full amount in cash at the counter.'}
            </Typography>
          </Box>

          <Box>
            {isVip && pricing.discountAmount > 0 ? (
              <Stack spacing={0.35} sx={{ mb: 0.75 }}>
                <Stack direction="row" justifyContent="space-between">
                  <Typography variant="caption" color="text.secondary">Subtotal</Typography>
                  <Typography variant="caption">{formatAppointmentAmount(pricing.originalTotalAmount)}</Typography>
                </Stack>
                <Stack direction="row" justifyContent="space-between">
                  <Typography variant="caption" color="warning.main">VIP discount</Typography>
                  <Typography variant="caption" color="warning.main">
                    −{formatAppointmentAmount(pricing.discountAmount)}
                  </Typography>
                </Stack>
              </Stack>
            ) : null}
            <BookingConsentSection
              accepted={termsAccepted}
              onAcceptedChange={setTermsAccepted}
              showQuestionnaire={showQuestionnaire}
              answers={healthAnswers}
              disabled={saving}
              onAnswerChange={(id, next) => {
                setHealthAnswers((current) => ({ ...current, [id]: next }));
              }}
            />

            <Stack direction="row" justifyContent="space-between" alignItems="baseline">
              <Typography variant="body2" color="text.secondary">
                Total due
              </Typography>
              <Typography variant="h5" fontWeight={800} sx={{ color: palette.primary }}>
                {formatAppointmentAmount(totalAmount)}
              </Typography>
            </Stack>
          </Box>
        </Stack>

        <Box sx={{ p: 1.5, borderTop: `1px solid ${palette.border}`, bgcolor: palette.backgroundAlt }}>
          <Stack direction="row" spacing={1}>
            <Button fullWidth variant="outlined" onClick={onClose} disabled={saving}>
              Cancel
            </Button>
            <Button
              fullWidth
              variant="contained"
              color="success"
              onClick={handleSubmit}
              disabled={!canSubmit}
              sx={{ fontWeight: 700 }}
            >
              {saving
                ? 'Charging…'
                : paymentChannel === 'online'
                  ? 'Pay online'
                  : 'Charge cash'}
            </Button>
          </Stack>
        </Box>
      </Box>
    </Box>
  );

  return (
    <>
    <Dialog
      open={open}
      onClose={saving ? undefined : onClose}
      fullWidth
      maxWidth={isPos ? false : 'sm'}
      PaperProps={isPos ? {
        sx: {
          width: 'min(1480px, calc(100vw - 16px))',
          maxWidth: '1480px',
          height: 'calc(100vh - 16px)',
          maxHeight: 'calc(100vh - 16px)',
          m: 1,
          borderRadius: 2,
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
        },
      } : undefined}
    >
      <DialogTitle sx={{ pr: 6, py: 1.5 }}>
        {isPos ? 'Point of Sale' : 'Set appointment'}
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.25 }}>
          {isPos
            ? dateLabel || 'Select a date'
            : `Shortcut from calendar · ${dateLabel || 'Select a date'}`}
        </Typography>
        <IconButton
          aria-label="Close"
          onClick={onClose}
          disabled={saving}
          sx={{ position: 'absolute', right: 8, top: 8 }}
        >
          <CloseIcon />
        </IconButton>
      </DialogTitle>

      <DialogContent
        dividers
        sx={isPos ? {
          p: { xs: 1.5, sm: 2 },
          bgcolor: palette.background,
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
        } : undefined}
      >
        {loading ? (
          <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', flex: 1, py: 6 }}>
            <CircularProgress size={32} />
          </Box>
        ) : isPos ? posForm : customerForm}
      </DialogContent>

      {!isPos ? (
        <DialogActions sx={{ px: 3, py: 2 }}>
          <Button onClick={onClose} disabled={saving}>Cancel</Button>
          <Button
            variant="contained"
            onClick={handleSubmit}
            disabled={!canSubmit}
          >
            {saving ? 'Submitting…' : 'Submit reservation'}
          </Button>
        </DialogActions>
      ) : null}
    </Dialog>

    <PosPaymentQrDialog
      open={qrOpen}
      amount={totalAmount}
      clientName={guestName.trim()}
      clientEmail={guestEmail.trim()}
      clientPhone={guestPhone.trim()}
      serviceLabel={selectedServices.map((service) => service.name).join(', ')}
      saving={saving}
      onClose={() => !saving && setQrOpen(false)}
      onConfirmPaid={() => completePosOrReservation({
        paymentMethod: 'qrph',
        paymentStatus: 'paid',
      })}
    />
    </>
  );
}

BookAppointmentDialog.propTypes = {
  open: PropTypes.bool.isRequired,
  selectedDate: PropTypes.instanceOf(Date),
  customer: PropTypes.shape({
    name: PropTypes.string,
    email: PropTypes.string,
    phone: PropTypes.string,
  }),
  variant: PropTypes.oneOf(['customer', 'pos']),
  onClose: PropTypes.func.isRequired,
  onBooked: PropTypes.func,
};

export default BookAppointmentDialog;
