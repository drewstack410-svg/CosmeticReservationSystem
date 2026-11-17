const { FieldValue, getFirestore } = require('firebase-admin/firestore');
const { getFirebaseAdmin } = require('../config/firebaseAdmin');
const paymongo = require('../utils/paymongo');
const {
  notifyStaffNewAppointment,
} = require('./notificationService');
const userModel = require('../models/user');
const { isSlotBookable } = require('../utils/doctorAvailability');
const { applyVipDiscount } = require('../utils/vipDiscount');
const {
  MAX_CLIENTS_PER_DAY,
  isDayFullyBooked,
  assertSingleServicePerReservation,
} = require('../utils/bookingLimits');
const { generateBookingNumber } = require('../utils/bookingNumber');
const {
  commitNewAppointment,
  releasePaymentHold,
} = require('../utils/slotConflict');

/** POS / receptionist → walk-in; mobile app (and other customer channels) → reserved. */
function normalizeTransactionSource(source) {
  const value = String(source || '').trim().toLowerCase();
  if (
    value === 'pos'
    || value === 'walk-in'
    || value === 'walkin'
    || value === 'walk_in'
  ) {
    return 'walk-in';
  }
  return 'reserved';
}

async function assertDoctorSlotAvailable(doctorName, date, timeSlot) {
  const normalizedDoctor = String(doctorName || '').trim();
  const normalizedDate = String(date || '').trim();
  const normalizedTimeSlot = String(timeSlot || '').trim();
  if (!normalizedDoctor || !normalizedDate || !normalizedTimeSlot) return;

  const doctors = await userModel.findDoctors();
  const doctor = doctors.find(
    (item) => String(item.name || '').trim().toLowerCase() === normalizedDoctor.toLowerCase(),
  );
  if (!doctor) return;

  if (!isSlotBookable(doctor.availability, normalizedDate, normalizedTimeSlot)) {
    const error = new Error('This doctor is unavailable for the selected date or time');
    error.statusCode = 409;
    throw error;
  }
}

function appointmentsCollection() {
  getFirebaseAdmin();
  return getFirestore().collection('appointments');
}

async function findAppointmentByPaymentIntentId(paymentIntentId) {
  const snapshot = await appointmentsCollection()
    .where('paymentIntentId', '==', paymentIntentId)
    .limit(1)
    .get();

  if (snapshot.empty) {
    return null;
  }

  const doc = snapshot.docs[0];
  return { id: doc.id, ...doc.data() };
}

async function createCashAppointment({
  userId,
  doctor,
  date,
  timeSlot,
  service,
  email,
  name,
  totalAmount,
  phone,
  paymentMethod = 'cash',
  paymentStatus = 'pending',
  confirmed = false,
  bookedBy = '',
  source = '',
  isVip = false,
  waiverAccepted = false,
  policyAccepted = false,
  healthQuestionnaire = null,
}) {
  const normalizedDoctor = String(doctor || '').trim();
  const normalizedDate = String(date || '').trim();
  const normalizedTimeSlot = String(timeSlot || '').trim();
  const normalizedService = String(service || '').trim();
  assertSingleServicePerReservation(normalizedService);
  const sourceNormalized = normalizeTransactionSource(source);
  const isWalkIn = sourceNormalized === 'walk-in' || sourceNormalized === 'pos';
  // Walk-in / POS always collects the full amount at the counter.
  const normalizedPaymentStatus = isWalkIn
    || String(paymentStatus || 'pending').trim().toLowerCase() === 'paid'
    ? 'paid'
    : 'pending';
  const normalizedPaymentMethod = String(paymentMethod || 'cash').trim().toLowerCase() || 'cash';
  const vipSale = isVip === true;
  const pricing = applyVipDiscount(totalAmount, vipSale);

  // Walk-in requires a specialist at the counter. Reserved (mobile) can defer assignment to staff.
  if (isWalkIn && !normalizedDoctor) {
    const error = new Error('Select a specialist for this walk-in sale');
    error.statusCode = 400;
    throw error;
  }

  if (normalizedDoctor) {
    await assertDoctorSlotAvailable(normalizedDoctor, normalizedDate, normalizedTimeSlot);
  }

  const dayBookings = await appointmentsCollection()
    .where('date', '==', normalizedDate)
    .get();
  if (isDayFullyBooked(dayBookings.size)) {
    const error = new Error(
      `This day is fully booked (max ${MAX_CLIENTS_PER_DAY} clients). Pick another date.`,
    );
    error.statusCode = 409;
    throw error;
  }

  const { normalizeAppointmentStatus, confirmedFromStatus } = require('../utils/appointmentStatus');
  const initialStatus = confirmed === true || isWalkIn || normalizedPaymentStatus === 'paid'
    ? (normalizedPaymentStatus === 'paid' ? 'completed' : 'approved')
    : 'pending';

  const payload = {
    bookingNumber: generateBookingNumber(),
    doctor: normalizedDoctor,
    date: normalizedDate,
    timeSlot: normalizedTimeSlot,
    service: normalizedService,
    email: String(email || '').trim(),
    name: String(name || '').trim(),
    phone: String(phone || '').trim(),
    userId: String(userId || '').trim(),
    totalAmount: pricing.totalAmount,
    paymentMethod: normalizedPaymentMethod,
    paymentStatus: normalizedPaymentStatus,
    status: normalizeAppointmentStatus(initialStatus, confirmed === true),
    confirmed: confirmedFromStatus(initialStatus) || confirmed === true,
    isVip: vipSale,
    waiverAccepted: waiverAccepted === true,
    policyAccepted: policyAccepted === true,
    createdAt: FieldValue.serverTimestamp(),
  };
  if (healthQuestionnaire && typeof healthQuestionnaire === 'object') {
    payload.healthQuestionnaire = healthQuestionnaire;
  }

  if (pricing.discountAmount > 0) {
    payload.originalTotalAmount = pricing.originalTotalAmount;
    payload.discountType = pricing.discountType;
    payload.discountValue = pricing.discountValue;
    payload.discountAmount = pricing.discountAmount;
    payload.discountNote = pricing.discountNote || 'VIP discount';
  }

  const bookedByUid = String(bookedBy || '').trim();
  if (bookedByUid) payload.bookedBy = bookedByUid;
  payload.source = sourceNormalized;

  if (normalizedPaymentStatus === 'paid') {
    payload.amountCollected = pricing.totalAmount;
    payload.balanceAmount = 0;
  }

  const docRef = await commitNewAppointment(payload);

  await notifyStaffNewAppointment(
    {
      doctor: normalizedDoctor,
      date: normalizedDate,
      timeSlot: normalizedTimeSlot,
      service: normalizedService,
      email: String(email || '').trim(),
      name: String(name || '').trim(),
      userId: String(userId || '').trim(),
    },
    docRef.id,
  );

  return {
    fulfilled: true,
    appointmentId: docRef.id,
    paymentStatus: normalizedPaymentStatus,
  };
}

async function fulfillAppointmentPayment({ paymentIntentId, intent, paymentMethodType }) {
  const metadata = intent?.metadata || {};
  if (metadata.checkoutType !== 'appointment') {
    return { skipped: true, reason: 'not_appointment' };
  }

  const existing = await findAppointmentByPaymentIntentId(paymentIntentId);
  if (existing) {
    return { alreadyFulfilled: true, appointmentId: existing.id };
  }

  await assertDoctorSlotAvailable(
    metadata.doctor || '',
    metadata.date || '',
    metadata.timeSlot || '',
  );

  const chargedAmount = Number(intent.amount || 0) / 100;
  const metaTotal = Number(metadata.totalAmount);
  const metaFee = Number(metadata.reservationFee);
  const totalAmount = Number.isFinite(metaTotal) && metaTotal > 0
    ? metaTotal
    : chargedAmount;
  let reservationFee = Number.isFinite(metaFee) && metaFee > 0
    ? metaFee
    : 0;
  if (reservationFee > totalAmount) reservationFee = totalAmount;
  const collected = reservationFee > 0 ? reservationFee : chargedAmount;
  const method =
    paymongo.normalizePaymentMethodType(paymentMethodType) ||
    paymongo.normalizePaymentMethodType(metadata.paymentMethodType) ||
    'gcash';

  const { normalizeAppointmentStatus, confirmedFromStatus } = require('../utils/appointmentStatus');
  const onlineStatus = 'pending';
  const payload = {
    bookingNumber: generateBookingNumber(),
    doctor: metadata.doctor || '',
    date: metadata.date || '',
    timeSlot: metadata.timeSlot || '',
    service: metadata.service || '',
    email: metadata.email || '',
    name: metadata.name || '',
    userId: metadata.userId || '',
    totalAmount,
    paymentMethod: method,
    paymentIntentId,
    // Reservation fee is collected now; remaining balance stays pending.
    paymentStatus: reservationFee > 0 && collected < totalAmount ? 'pending' : 'paid',
    status: normalizeAppointmentStatus(onlineStatus, false),
    confirmed: confirmedFromStatus(onlineStatus),
    source: normalizeTransactionSource(metadata.source || 'reserved'),
    waiverAccepted: metadata.waiverAccepted === 'true' || metadata.waiverAccepted === true,
    policyAccepted: metadata.policyAccepted === 'true' || metadata.policyAccepted === true,
    createdAt: FieldValue.serverTimestamp(),
  };
  if (metadata.userId) {
    const bookingUser = await userModel.findById(metadata.userId);
    if (bookingUser?.healthQuestionnaire?.completed === true) {
      payload.healthQuestionnaire = bookingUser.healthQuestionnaire;
    }
  }
  if (reservationFee > 0) {
    payload.reservationFee = reservationFee;
    payload.amountCollected = collected;
    payload.balanceAmount = Math.max(0, totalAmount - collected);
  }
  const docRef = await commitNewAppointment(payload, {
    allowHoldForUserId: metadata.userId || '',
    allowHoldForPaymentIntentId: paymentIntentId,
  });

  await releasePaymentHold({
    date: metadata.date,
    timeSlot: metadata.timeSlot,
    paymentIntentId,
    userId: metadata.userId,
  }).catch(() => {});

  await notifyStaffNewAppointment(
    {
      doctor: metadata.doctor || '',
      date: metadata.date || '',
      timeSlot: metadata.timeSlot || '',
      service: metadata.service || '',
      email: metadata.email || '',
      name: metadata.name || '',
      userId: metadata.userId || '',
    },
    docRef.id,
  );

  return { fulfilled: true, appointmentId: docRef.id };
}

module.exports = {
  findAppointmentByPaymentIntentId,
  createCashAppointment,
  fulfillAppointmentPayment,
  assertDoctorSlotAvailable,
};
