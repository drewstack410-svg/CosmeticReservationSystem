/**
 * Appointment workflow statuses for front-desk management.
 */

export const APPOINTMENT_STATUSES = [
  {
    value: 'pending',
    label: 'Pending',
    color: 'warning',
    description: 'Waiting for admin/receptionist approval.',
  },
  {
    value: 'approved',
    label: 'Approved',
    color: 'success',
    description: 'Reservation approved by admin/receptionist.',
  },
  {
    value: 'rejected',
    label: 'Rejected',
    color: 'error',
    description: 'Reservation was not approved.',
  },
  {
    value: 'cancelled',
    label: 'Cancelled',
    color: 'default',
    description: 'Client no-show or did not attend (including after reschedule).',
  },
  {
    value: 'reschedule',
    label: 'Reschedule',
    color: 'info',
    description: 'Admin/receptionist moved the booking to a new schedule.',
  },
  {
    value: 'completed',
    label: 'Completed',
    color: 'primary',
    description: 'Client has paid in full.',
  },
];

const STATUS_SET = new Set(APPOINTMENT_STATUSES.map((item) => item.value));

export function normalizeAppointmentStatus(raw, confirmed) {
  const value = String(raw || '').trim().toLowerCase();
  if (STATUS_SET.has(value)) return value;
  // Legacy documents used confirmed boolean only.
  if (confirmed === true) return 'approved';
  return 'pending';
}

export function appointmentStatusMeta(appointment) {
  const value = normalizeAppointmentStatus(appointment?.status, appointment?.confirmed);
  return APPOINTMENT_STATUSES.find((item) => item.value === value) || APPOINTMENT_STATUSES[0];
}

export function appointmentStatusLabel(appointment) {
  return appointmentStatusMeta(appointment).label;
}

export function appointmentStatusColor(appointment) {
  return appointmentStatusMeta(appointment).color;
}

/** Keep legacy `confirmed` in sync with the new status field. */
export function confirmedFromStatus(status) {
  const value = String(status || '').trim().toLowerCase();
  return value === 'approved' || value === 'completed' || value === 'reschedule';
}
