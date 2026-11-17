const APPOINTMENT_STATUSES = [
  'pending',
  'approved',
  'rejected',
  'cancelled',
  'reschedule',
  'completed',
];

const STATUS_SET = new Set(APPOINTMENT_STATUSES);

function normalizeAppointmentStatus(raw, confirmed) {
  const value = String(raw || '').trim().toLowerCase();
  if (STATUS_SET.has(value)) return value;
  if (confirmed === true) return 'approved';
  return 'pending';
}

function confirmedFromStatus(status) {
  const value = String(status || '').trim().toLowerCase();
  return value === 'approved' || value === 'completed' || value === 'reschedule';
}

module.exports = {
  APPOINTMENT_STATUSES,
  normalizeAppointmentStatus,
  confirmedFromStatus,
};
