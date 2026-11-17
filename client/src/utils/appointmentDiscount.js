/**
 * Client-side appointment discount helpers.
 */

export function roundMoney(value) {
  return Math.round((Number(value) || 0) * 100) / 100;
}

export function resolveOriginalTotal(appointment = {}) {
  const original = Number(appointment.originalTotalAmount);
  if (Number.isFinite(original) && original > 0) return roundMoney(original);
  return roundMoney(appointment.totalAmount);
}

export function hasAppointmentDiscount(appointment) {
  const amount = Number(appointment?.discountAmount);
  return Number.isFinite(amount) && amount > 0;
}

/** Visible VIP / discount tag under Amount (list + cards). */
export function appointmentDiscountTag(appointment) {
  if (hasAppointmentDiscount(appointment)) {
    const amount = roundMoney(appointment.discountAmount);
    const note = String(appointment.discountNote || '').trim();
    const isVip = appointment?.isVip === true
      || /^vip\b/i.test(note)
      || note.toLowerCase() === 'vip discount';
    const prefix = isVip ? 'VIP' : (note || 'Discount');
    return {
      label: `${prefix} −₱${amount.toLocaleString('en-PH', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })}`,
      amount,
    };
  }
  if (appointment?.isVip === true) {
    return { label: 'VIP', amount: 0 };
  }
  return null;
}

export function computeDiscountPreview({
  originalTotal,
  discountType,
  discountValue,
}) {
  const base = roundMoney(originalTotal);
  const type = String(discountType || '').trim().toLowerCase();
  const value = Number(discountValue);

  if (!Number.isFinite(base) || base < 0) {
    throw new Error('Invalid appointment total');
  }
  if (type !== 'amount' && type !== 'percent') {
    throw new Error('Choose amount or percentage');
  }
  if (!Number.isFinite(value) || value < 0) {
    throw new Error('Enter a valid discount value');
  }

  let discountAmount = 0;
  if (type === 'percent') {
    if (value > 100) throw new Error('Percentage cannot exceed 100%');
    discountAmount = roundMoney(base * (value / 100));
  } else {
    discountAmount = roundMoney(value);
    if (discountAmount > base) {
      throw new Error('Discount cannot exceed the original total');
    }
  }

  return {
    originalTotalAmount: base,
    discountType: type,
    discountValue: roundMoney(value),
    discountAmount,
    totalAmount: roundMoney(Math.max(0, base - discountAmount)),
  };
}

export function formatDiscountLabel(appointment) {
  if (!hasAppointmentDiscount(appointment)) return '';
  const type = String(appointment.discountType || '').toLowerCase();
  if (type === 'percent') {
    return `${Number(appointment.discountValue) || 0}%`;
  }
  return `₱${roundMoney(appointment.discountAmount).toLocaleString('en-PH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}
