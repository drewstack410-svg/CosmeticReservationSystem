/**
 * Appointment dates are stored as M/D/YYYY with time like "11:00 AM"
 * in the clinic's local timezone (Philippines).
 */
const CLINIC_UTC_OFFSET = '+08:00';

function pad2(value) {
  return String(value).padStart(2, '0');
}

/**
 * Parse appointment date + timeSlot into a Date (absolute instant).
 * Returns null when the fields are missing or invalid.
 */
function parseAppointmentDateTime(appointment) {
  const dateRaw = String(appointment?.date || '').trim();
  if (!dateRaw) return null;

  const dateParts = dateRaw.split('/');
  if (dateParts.length !== 3) return null;

  const month = Number.parseInt(dateParts[0], 10);
  const day = Number.parseInt(dateParts[1], 10);
  const year = Number.parseInt(dateParts[2], 10);
  if (!month || !day || !year) return null;

  let hour = 0;
  let minute = 0;
  const timeRaw = String(appointment?.timeSlot || '').trim();
  const match = /^(\d{1,2}):(\d{2})\s*(AM|PM)$/i.exec(timeRaw);
  if (match) {
    hour = Number.parseInt(match[1], 10);
    minute = Number.parseInt(match[2], 10);
    const period = match[3].toUpperCase();
    if (period === 'PM' && hour !== 12) hour += 12;
    if (period === 'AM' && hour === 12) hour = 0;
  }

  const iso = `${year}-${pad2(month)}-${pad2(day)}T${pad2(hour)}:${pad2(minute)}:00${CLINIC_UTC_OFFSET}`;
  const parsed = new Date(iso);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

module.exports = {
  CLINIC_UTC_OFFSET,
  parseAppointmentDateTime,
};
