import { normalizeAppointmentStatus } from './appointmentStatus';

/** Human-readable booking reference (unique per appointment). */
export function formatBookingNumber(appointment) {
  const explicit = String(appointment?.bookingNumber || '').trim();
  if (explicit) return explicit;
  const id = String(appointment?.id || '').trim();
  if (!id) return '—';
  const compact = id.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
  return `CRS-${compact.slice(-8) || compact}`;
}

/** VIP vs Non-VIP — prefers appointment flag, then linked client profile. */
export function appointmentClientTypeLabel(appointment, clientProfile = null) {
  if (appointment?.isVip === true || clientProfile?.isVip === true) return 'VIP';
  return 'Non-VIP';
}

export function isAppointmentVip(appointment, clientProfile = null) {
  return appointmentClientTypeLabel(appointment, clientProfile) === 'VIP';
}

export function parseAppointmentDateTime(appointment) {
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

  return new Date(year, month - 1, day, hour, minute);
}

export function appointmentPaymentLabel(method) {
  // Lazily import-friendly copy of paymentMethods labels (avoid circular deps).
  const value = String(method || '').trim().toLowerCase();
  if (!value) return '—';
  if (value === 'cash') return 'Cash';
  if (value === 'gcash') return 'GCash';
  if (value === 'paymaya' || value === 'maya') return 'Maya';
  if (value === 'bpi') return 'BPI';
  if (value === 'bdo') return 'BDO';
  if (value === 'card') return 'Credit / Debit Card';
  if (value === 'other') return 'Other';
  return method;
}

/** POS / receptionist sales → Walk-in; mobile (and other customer bookings) → Reserved. */
export function appointmentTransactionTypeLabel(source) {
  const value = String(source || '').trim().toLowerCase();
  if (
    value === 'pos'
    || value === 'walk-in'
    || value === 'walkin'
    || value === 'walk_in'
  ) {
    return 'Walk-in';
  }
  return 'Reserved';
}

export function isWalkInAppointment(appointment) {
  const value = String(appointment?.source || '').trim().toLowerCase();
  return (
    value === 'pos'
    || value === 'walk-in'
    || value === 'walkin'
    || value === 'walk_in'
  );
}

export function appointmentPaymentStatusLabel(status) {
  const value = String(status || '').trim().toLowerCase();
  if (!value) return '—';
  if (value === 'paid') return 'Paid';
  if (value === 'pending') return 'Pending';
  return status;
}

export function appointmentTimingLabel(appointment) {
  const at = parseAppointmentDateTime(appointment);
  if (!at) return '—';
  return at.getTime() > Date.now() ? 'Upcoming' : 'Past';
}

export function formatAppointmentAmount(value) {
  const amount = Number(value);
  if (!Number.isFinite(amount)) return '—';
  return `₱${amount.toLocaleString('en-PH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

/**
 * Receipt lines for one visit: service charge, discount, total,
 * reservation fee when that is all that has been collected, amount paid, and balance.
 */
export function appointmentReceipt(appointment) {
  const total = Number(appointment?.totalAmount) || 0;
  const original = appointment?.originalTotalAmount != null
    ? Number(appointment.originalTotalAmount) || total
    : total;
  const discount = Number(appointment?.discountAmount) || 0;
  const reservationFee = Number(appointment?.reservationFee) || 0;
  const paymentStatus = String(appointment?.paymentStatus || '').trim().toLowerCase();
  const settled = paymentStatus === 'paid';

  let amountPaid = Number(appointment?.amountCollected) || 0;
  let balance = Number(appointment?.balanceAmount) || 0;

  if (settled) {
    amountPaid = total;
    balance = 0;
  } else if (amountPaid <= 0 && reservationFee > 0) {
    amountPaid = Math.min(reservationFee, total || reservationFee);
    balance = Math.max(0, total - amountPaid);
  } else if (balance <= 0 && amountPaid > 0 && amountPaid + 0.009 < total) {
    balance = Math.max(0, total - amountPaid);
  } else if (amountPaid <= 0) {
    balance = balance > 0 ? balance : total;
  }

  const feeOnly = !settled && reservationFee > 0 && amountPaid + 0.009 < total;
  const serviceLabel = String(appointment?.service || '').trim() || 'Service';
  const lines = [
    { label: serviceLabel, amount: discount > 0 ? original : total },
  ];
  if (discount > 0) {
    lines.push({ label: 'Discount', amount: -discount });
  }
  lines.push({ label: 'Total', amount: total, emphasis: true });
  if (feeOnly) {
    lines.push({ label: 'Reservation fee paid', amount: amountPaid });
    lines.push({ label: 'Balance', amount: balance });
  } else {
    if (reservationFee > 0 && reservationFee + 0.009 < total) {
      lines.push({ label: 'Reservation fee', amount: reservationFee });
    }
    lines.push({ label: 'Amount paid', amount: amountPaid, emphasis: true });
    if (balance > 0) {
      lines.push({ label: 'Balance', amount: balance });
    }
  }

  return {
    lines,
    total,
    amountPaid,
    balance,
    reservationFee,
    feeOnly,
  };
}

export function filterAppointments(appointments, {
  searchQuery = '',
  statusFilter = 'all',
  timingFilter = 'all',
  paymentFilter = 'all',
} = {}) {
  const query = searchQuery.trim().toLowerCase();

  return appointments.filter((appointment) => {
    if (statusFilter && statusFilter !== 'all') {
      const status = normalizeAppointmentStatus(appointment.status, appointment.confirmed);
      if (statusFilter === 'confirmed') {
        if (status !== 'approved' && status !== 'completed' && status !== 'reschedule') {
          return false;
        }
      } else if (status !== statusFilter) {
        return false;
      }
    }

    const method = String(appointment.paymentMethod || '').toLowerCase();
    if (paymentFilter === 'cash' && method !== 'cash') return false;
    if (paymentFilter === 'online' && (method === 'cash' || !method)) return false;
    if (
      paymentFilter !== 'all'
      && paymentFilter !== 'cash'
      && paymentFilter !== 'online'
      && method !== paymentFilter
    ) {
      return false;
    }

    const at = parseAppointmentDateTime(appointment);
    const now = Date.now();
    if (timingFilter === 'upcoming' && (!at || at.getTime() <= now)) return false;
    if (timingFilter === 'past' && at && at.getTime() > now) return false;

    if (!query) return true;

    const haystack = [
      appointment.service,
      appointment.doctor,
      appointment.name,
      appointment.email,
      appointment.date,
      appointment.timeSlot,
      appointment.paymentMethod,
    ]
      .map((part) => String(part || '').toLowerCase())
      .join(' ');

    return haystack.includes(query);
  });
}

function serializeTimestamp(value) {
  if (!value) return null;
  if (typeof value.toDate === 'function') {
    return value.toDate().toISOString();
  }
  if (value instanceof Date) {
    return value.toISOString();
  }
  return value;
}

export function serializeFirestoreAppointment(doc) {
  const data = doc.data() || {};
  const discountAmount = Number(data.discountAmount);
  const hasDiscount = Number.isFinite(discountAmount) && discountAmount > 0;
  return {
    id: doc.id,
    bookingNumber: String(data.bookingNumber || '').trim(),
    doctor: data.doctor || '',
    doctorId: String(data.doctorId || '').trim(),
    date: data.date || '',
    timeSlot: data.timeSlot || '',
    service: data.service || '',
    serviceIds: Array.isArray(data.serviceIds) ? data.serviceIds.filter(Boolean) : [],
    email: data.email || '',
    name: data.name || '',
    phone: data.phone || '',
    userId: data.userId || '',
    adminRemark: String(data.adminRemark || '').trim(),
    adminRemarkUpdatedAt: serializeTimestamp(data.adminRemarkUpdatedAt),
    adminRemarkUpdatedBy: String(data.adminRemarkUpdatedBy || '').trim(),
    totalAmount: Number(data.totalAmount) || 0,
    originalTotalAmount: data.originalTotalAmount != null
      ? Number(data.originalTotalAmount) || 0
      : null,
    discountType: hasDiscount ? (data.discountType || '') : '',
    discountValue: hasDiscount ? (Number(data.discountValue) || 0) : null,
    discountAmount: hasDiscount ? discountAmount : null,
    discountNote: hasDiscount ? String(data.discountNote || '') : '',
    discountAppliedAt: hasDiscount ? serializeTimestamp(data.discountAppliedAt) : null,
    discountAppliedBy: hasDiscount ? String(data.discountAppliedBy || '') : '',
    paymentMethod: data.paymentMethod || '',
    paymentStatus: data.paymentStatus || '',
    paymentIntentId: data.paymentIntentId || '',
    source: data.source || '',
    bookedBy: data.bookedBy || '',
    reservationFee: Number(data.reservationFee) || 0,
    balanceAmount: Number(data.balanceAmount) || 0,
    amountCollected: Number(data.amountCollected) || 0,
    status: (() => {
      const value = String(data.status || '').trim().toLowerCase();
      const allowed = new Set([
        'pending', 'approved', 'rejected', 'cancelled', 'reschedule', 'completed',
      ]);
      if (allowed.has(value)) return value;
      return data.confirmed === true ? 'approved' : 'pending';
    })(),
    confirmed: data.confirmed === true,
    isVip: data.isVip === true,
    createdAt: serializeTimestamp(data.createdAt),
  };
}

export function sortAppointments(items) {
  return [...items].sort((a, b) => {
    const aAt = parseAppointmentDateTime(a);
    const bAt = parseAppointmentDateTime(b);
    if (aAt && bAt) return bAt.getTime() - aAt.getTime();
    return String(b.date || '').localeCompare(String(a.date || ''));
  });
}

export function findServiceByAppointmentName(services, serviceField) {
  const raw = String(serviceField || '').trim();
  if (!raw || !Array.isArray(services)) return null;

  const parts = raw.split(',');
  for (const part of parts) {
    const target = part.trim().toLowerCase();
    if (!target) continue;

    const match = services.find(
      (service) => String(service?.name || '').trim().toLowerCase() === target,
    );
    if (match) return match;
  }

  return null;
}
