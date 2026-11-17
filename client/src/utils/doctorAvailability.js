/**
 * Doctor booking availability helpers.
 * Aligns with mobile fixed slots: 9–11 AM, 1–3 PM.
 */

export const BOOKING_TIME_SLOTS = [
  '9:00 AM',
  '10:00 AM',
  '11:00 AM',
  '1:00 PM',
  '2:00 PM',
  '3:00 PM',
];

export const WEEKDAY_LABELS = [
  'Sunday',
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
];

/** Default: Mon–Sat open, Sunday closed. */
export function defaultAvailability() {
  return {
    weekdays: {
      0: false,
      1: true,
      2: true,
      3: true,
      4: true,
      5: true,
      6: true,
    },
    blockedDates: [],
    blockedSlotsByDate: {},
  };
}

function normalizeDateKey(value) {
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return `${value.getMonth() + 1}/${value.getDate()}/${value.getFullYear()}`;
  }
  const raw = String(value || '').trim();
  if (!raw) return '';
  const match = raw.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (match) {
    return `${Number(match[1])}/${Number(match[2])}/${match[3]}`;
  }
  const parsed = new Date(raw);
  if (!Number.isNaN(parsed.getTime())) {
    return `${parsed.getMonth() + 1}/${parsed.getDate()}/${parsed.getFullYear()}`;
  }
  return raw;
}

export function normalizeAvailability(raw) {
  const base = defaultAvailability();
  if (!raw || typeof raw !== 'object') return base;

  const weekdays = { ...base.weekdays };
  const sourceWeekdays = raw.weekdays && typeof raw.weekdays === 'object'
    ? raw.weekdays
    : {};
  for (let day = 0; day <= 6; day += 1) {
    const key = String(day);
    if (sourceWeekdays[day] !== undefined) {
      weekdays[day] = Boolean(sourceWeekdays[day]);
    } else if (sourceWeekdays[key] !== undefined) {
      weekdays[day] = Boolean(sourceWeekdays[key]);
    }
  }

  const blockedDates = Array.isArray(raw.blockedDates)
    ? [...new Set(raw.blockedDates.map(normalizeDateKey).filter(Boolean))]
    : [];

  const blockedSlotsByDate = {};
  const sourceSlots = raw.blockedSlotsByDate && typeof raw.blockedSlotsByDate === 'object'
    ? raw.blockedSlotsByDate
    : {};
  Object.entries(sourceSlots).forEach(([dateKey, slots]) => {
    const key = normalizeDateKey(dateKey);
    if (!key || !Array.isArray(slots)) return;
    const cleaned = [...new Set(
      slots.map((slot) => String(slot || '').trim()).filter(Boolean),
    )];
    if (cleaned.length) blockedSlotsByDate[key] = cleaned;
  });

  return { weekdays, blockedDates, blockedSlotsByDate };
}

export function formatPosDateKey(date) {
  return normalizeDateKey(date);
}

export function isDateBookable(availability, date) {
  const avail = normalizeAvailability(availability);
  const d = date instanceof Date ? date : new Date(date);
  if (Number.isNaN(d.getTime())) return false;
  if (!avail.weekdays[d.getDay()]) return false;
  const key = formatPosDateKey(d);
  if (avail.blockedDates.includes(key)) return false;
  return true;
}

export function getBlockedSlotsForDate(availability, date) {
  const avail = normalizeAvailability(availability);
  const key = formatPosDateKey(date);
  return Array.isArray(avail.blockedSlotsByDate[key])
    ? avail.blockedSlotsByDate[key]
    : [];
}

/**
 * Slots a patient may book for this doctor on a given date
 * (before subtracting already-booked appointments).
 */
export function getAvailableSlotsForDate(availability, date, allSlots = BOOKING_TIME_SLOTS) {
  if (!isDateBookable(availability, date)) return [];
  const blocked = new Set(getBlockedSlotsForDate(availability, date));
  return allSlots.filter((slot) => !blocked.has(slot));
}

export function isSlotBookable(availability, date, timeSlot) {
  const slot = String(timeSlot || '').trim();
  if (!slot) return false;
  return getAvailableSlotsForDate(availability, date).includes(slot);
}

/**
 * A calendar date stays bookable while at least one doctor has an open slot.
 * With no doctor records yet, the date is left open.
 */
export function hasBookableDoctor(doctors, date) {
  const list = Array.isArray(doctors) ? doctors : [];
  if (!list.length) return true;
  return list.some((doctor) => getAvailableSlotsForDate(doctor?.availability, date).length > 0);
}
