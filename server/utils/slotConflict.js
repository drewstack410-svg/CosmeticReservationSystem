const { FieldValue, getFirestore } = require('firebase-admin/firestore');
const { getFirebaseAdmin } = require('../config/firebaseAdmin');
const { normalizeAppointmentStatus } = require('./appointmentStatus');

/** Statuses that still hold the time. Cancelled and rejected free the slot. */
const OCCUPYING_STATUSES = new Set(['pending', 'approved', 'reschedule', 'completed']);

/** Soft hold while a client finishes PayMongo QR (first-come booking window). */
const PAYMENT_HOLD_SECONDS = 10 * 60;

function appointmentsCollection() {
  getFirebaseAdmin();
  return getFirestore().collection('appointments');
}

function slotLocksCollection() {
  getFirebaseAdmin();
  return getFirestore().collection('appointmentSlots');
}

function slotHoldsCollection() {
  getFirebaseAdmin();
  return getFirestore().collection('appointmentSlotHolds');
}

function occupiesSlot(data) {
  const status = normalizeAppointmentStatus(data?.status, data?.confirmed === true);
  return OCCUPYING_STATUSES.has(status);
}

function slotDocId(date, timeSlot) {
  return `${String(date || '').trim()}__${String(timeSlot || '').trim()}`
    .replace(/[/\\#[\]?\s]+/g, '_')
    .slice(0, 700);
}

function conflictError() {
  const error = new Error('This time is already booked. Choose another slot.');
  error.statusCode = 409;
  return error;
}

function findConflict(docs, { timeSlot, excludeId } = {}) {
  const slot = String(timeSlot || '').trim();
  return docs.find((doc) => {
    if (!slot || (excludeId && doc.id === excludeId)) return false;
    const data = typeof doc.data === 'function' ? doc.data() : doc;
    if (String(data?.timeSlot || '').trim() !== slot) return false;
    return occupiesSlot(data);
  }) || null;
}

function isHoldActive(data, nowMs = Date.now()) {
  const expiresAt = data?.expiresAt;
  if (!expiresAt) return false;
  const ms = typeof expiresAt.toMillis === 'function'
    ? expiresAt.toMillis()
    : new Date(expiresAt).getTime();
  return Number.isFinite(ms) && ms > nowMs;
}

/**
 * First active booking for a date + time wins.
 * Later bookings for that same time fail.
 * Active payment holds (10 min) also block the slot.
 */
async function assertTimeSlotOpen({
  date,
  timeSlot,
  excludeId,
  allowHoldForUserId,
  allowHoldForPaymentIntentId,
} = {}) {
  const normalizedDate = String(date || '').trim();
  const normalizedTimeSlot = String(timeSlot || '').trim();
  if (!normalizedDate || !normalizedTimeSlot) {
    const error = new Error('Date and time slot are required');
    error.statusCode = 400;
    throw error;
  }

  const snapshot = await appointmentsCollection()
    .where('date', '==', normalizedDate)
    .get();

  if (findConflict(snapshot.docs, { timeSlot: normalizedTimeSlot, excludeId })) {
    throw conflictError();
  }

  const holdRef = slotHoldsCollection().doc(slotDocId(normalizedDate, normalizedTimeSlot));
  const holdSnap = await holdRef.get();
  if (holdSnap.exists && isHoldActive(holdSnap.data())) {
    const hold = holdSnap.data() || {};
    const sameUser = allowHoldForUserId
      && String(hold.userId || '') === String(allowHoldForUserId || '');
    const sameIntent = allowHoldForPaymentIntentId
      && String(hold.paymentIntentId || '') === String(allowHoldForPaymentIntentId || '');
    if (!sameUser && !sameIntent) {
      const error = new Error(
        'This time is temporarily held by another client (10-minute payment window). Choose another slot.',
      );
      error.statusCode = 409;
      throw error;
    }
  }
}

/**
 * Soft-lock a slot for 10 minutes while the client pays (paunahan / first-come).
 * Returns hold expiry so the app can show a countdown.
 */
async function acquirePaymentHold({
  date,
  timeSlot,
  userId,
  paymentIntentId,
} = {}) {
  const normalizedDate = String(date || '').trim();
  const normalizedTimeSlot = String(timeSlot || '').trim();
  const uid = String(userId || '').trim();
  const intentId = String(paymentIntentId || '').trim();
  if (!normalizedDate || !normalizedTimeSlot || !uid || !intentId) {
    const error = new Error('date, timeSlot, userId, and paymentIntentId are required for a slot hold');
    error.statusCode = 400;
    throw error;
  }

  await assertTimeSlotOpen({
    date: normalizedDate,
    timeSlot: normalizedTimeSlot,
    allowHoldForUserId: uid,
  });

  const holdRef = slotHoldsCollection().doc(slotDocId(normalizedDate, normalizedTimeSlot));
  const expiresAt = new Date(Date.now() + PAYMENT_HOLD_SECONDS * 1000);

  await getFirestore().runTransaction(async (transaction) => {
    const holdSnap = await transaction.get(holdRef);
    if (holdSnap.exists && isHoldActive(holdSnap.data())) {
      const hold = holdSnap.data() || {};
      const sameUser = String(hold.userId || '') === uid;
      if (!sameUser) {
        throw conflictError();
      }
    }

    transaction.set(holdRef, {
      date: normalizedDate,
      timeSlot: normalizedTimeSlot,
      userId: uid,
      paymentIntentId: intentId,
      expiresAt,
      holdSeconds: PAYMENT_HOLD_SECONDS,
      updatedAt: FieldValue.serverTimestamp(),
    });
  });

  return {
    date: normalizedDate,
    timeSlot: normalizedTimeSlot,
    holdSeconds: PAYMENT_HOLD_SECONDS,
    holdExpiresAt: expiresAt.toISOString(),
  };
}

async function releasePaymentHold({ date, timeSlot, paymentIntentId, userId } = {}) {
  const holdRef = slotHoldsCollection().doc(
    slotDocId(String(date || '').trim(), String(timeSlot || '').trim()),
  );
  const db = getFirestore();
  await db.runTransaction(async (transaction) => {
    const holdSnap = await transaction.get(holdRef);
    if (!holdSnap.exists) return;
    const hold = holdSnap.data() || {};
    if (paymentIntentId && String(hold.paymentIntentId || '') !== String(paymentIntentId)) {
      return;
    }
    if (userId && String(hold.userId || '') !== String(userId)) {
      return;
    }
    transaction.delete(holdRef);
  });
}

/** Active soft-holds for a calendar date (for booked-slots UI). */
async function listActiveHeldSlots(date) {
  const normalizedDate = String(date || '').trim();
  if (!normalizedDate) return [];

  const snapshot = await slotHoldsCollection()
    .where('date', '==', normalizedDate)
    .get();

  const now = Date.now();
  return snapshot.docs
    .filter((doc) => isHoldActive(doc.data(), now))
    .map((doc) => String(doc.data()?.timeSlot || '').trim())
    .filter(Boolean);
}

async function commitNewAppointment(payload, {
  allowHoldForUserId,
  allowHoldForPaymentIntentId,
} = {}) {
  const date = String(payload?.date || '').trim();
  const timeSlot = String(payload?.timeSlot || '').trim();
  // Paid checkout still owns the soft hold — allow that same user/intent through.
  await assertTimeSlotOpen({
    date,
    timeSlot,
    allowHoldForUserId,
    allowHoldForPaymentIntentId,
  });

  const db = getFirestore();
  const appointmentRef = appointmentsCollection().doc();
  const lockRef = slotLocksCollection().doc(slotDocId(date, timeSlot));

  await db.runTransaction(async (transaction) => {
    const lockSnap = await transaction.get(lockRef);
    if (lockSnap.exists) {
      const heldId = String(lockSnap.data()?.appointmentId || '');
      if (heldId && heldId !== appointmentRef.id) {
        const held = await transaction.get(appointmentsCollection().doc(heldId));
        if (held.exists && occupiesSlot(held.data())) {
          throw conflictError();
        }
      }
    }

    transaction.set(lockRef, {
      appointmentId: appointmentRef.id,
      date,
      timeSlot,
      updatedAt: FieldValue.serverTimestamp(),
    });
    transaction.set(appointmentRef, payload);
  });

  return appointmentRef;
}

async function releaseSlot(date, timeSlot, appointmentId) {
  const lockRef = slotLocksCollection().doc(slotDocId(date, timeSlot));
  const db = getFirestore();
  await db.runTransaction(async (transaction) => {
    const lockSnap = await transaction.get(lockRef);
    if (!lockSnap.exists) return;
    if (String(lockSnap.data()?.appointmentId || '') !== String(appointmentId || '')) return;
    transaction.delete(lockRef);
  });
}

/**
 * Move the held time when a visit is rescheduled.
 * The previous slot is released only after the new one is free.
 */
async function moveSlot({
  appointmentId,
  fromDate,
  fromTimeSlot,
  toDate,
  toTimeSlot,
}) {
  const nextDate = String(toDate || '').trim();
  const nextTimeSlot = String(toTimeSlot || '').trim();
  const prevDate = String(fromDate || '').trim();
  const prevTimeSlot = String(fromTimeSlot || '').trim();
  if (nextDate === prevDate && nextTimeSlot === prevTimeSlot) return;

  await assertTimeSlotOpen({
    date: nextDate,
    timeSlot: nextTimeSlot,
    excludeId: appointmentId,
  });

  const db = getFirestore();
  const nextRef = slotLocksCollection().doc(slotDocId(nextDate, nextTimeSlot));
  const prevRef = slotLocksCollection().doc(slotDocId(prevDate, prevTimeSlot));

  await db.runTransaction(async (transaction) => {
    const nextSnap = await transaction.get(nextRef);
    if (nextSnap.exists) {
      const heldId = String(nextSnap.data()?.appointmentId || '');
      if (heldId && heldId !== String(appointmentId || '')) {
        const held = await transaction.get(appointmentsCollection().doc(heldId));
        if (held.exists && occupiesSlot(held.data())) {
          throw conflictError();
        }
      }
    }

    const prevSnap = prevRef.id === nextRef.id ? nextSnap : await transaction.get(prevRef);
    if (
      prevRef.id !== nextRef.id
      && prevSnap.exists
      && String(prevSnap.data()?.appointmentId || '') === String(appointmentId || '')
    ) {
      transaction.delete(prevRef);
    }

    transaction.set(nextRef, {
      appointmentId: String(appointmentId || ''),
      date: nextDate,
      timeSlot: nextTimeSlot,
      updatedAt: FieldValue.serverTimestamp(),
    });
  });
}

module.exports = {
  OCCUPYING_STATUSES,
  PAYMENT_HOLD_SECONDS,
  occupiesSlot,
  findConflict,
  assertTimeSlotOpen,
  acquirePaymentHold,
  releasePaymentHold,
  listActiveHeldSlots,
  commitNewAppointment,
  releaseSlot,
  moveSlot,
};
