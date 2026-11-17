const { FieldValue, getFirestore } = require('firebase-admin/firestore');
const { getFirebaseAdmin } = require('../config/firebaseAdmin');
const { parseAppointmentDateTime } = require('../utils/appointmentDateTime');
const { normalizeAppointmentStatus } = require('../utils/appointmentStatus');
const {
  notifyCustomerAppointmentReminder,
} = require('./notificationService');

const REMINDER_WINDOW_MS = 24 * 60 * 60 * 1000;
const REMINDABLE_STATUSES = new Set(['pending', 'approved', 'reschedule']);

function appointmentsCollection() {
  getFirebaseAdmin();
  return getFirestore().collection('appointments');
}

/**
 * Find upcoming appointments with ≤ 24 hours remaining and notify
 * each customer once (system/push + email).
 */
async function runAppointmentReminders({ now = new Date() } = {}) {
  const nowMs = now.getTime();
  const windowEndMs = nowMs + REMINDER_WINDOW_MS;

  const snapshot = await appointmentsCollection().get();
  const results = {
    scanned: snapshot.size,
    due: 0,
    sent: 0,
    skipped: 0,
    failed: 0,
    errors: [],
  };

  for (const doc of snapshot.docs) {
    const data = doc.data() || {};
    const status = normalizeAppointmentStatus(data.status, data.confirmed === true);
    if (!REMINDABLE_STATUSES.has(status)) {
      results.skipped += 1;
      continue;
    }
    if (data.reminder24hSentAt) {
      results.skipped += 1;
      continue;
    }

    const at = parseAppointmentDateTime(data);
    if (!at) {
      results.skipped += 1;
      continue;
    }

    const atMs = at.getTime();
    if (atMs <= nowMs || atMs > windowEndMs) {
      results.skipped += 1;
      continue;
    }

    results.due += 1;
    try {
      await notifyCustomerAppointmentReminder(
        {
          userId: data.userId,
          email: data.email,
          name: data.name,
          service: data.service,
          date: data.date,
          timeSlot: data.timeSlot,
          doctor: data.doctor,
        },
        doc.id,
      );

      await doc.ref.update({
        reminder24hSentAt: FieldValue.serverTimestamp(),
        reminder24hSentFor: `${data.date || ''} ${data.timeSlot || ''}`.trim(),
      });
      results.sent += 1;
    } catch (err) {
      results.failed += 1;
      results.errors.push({ id: doc.id, error: err.message });
      console.warn(`24h reminder failed for ${doc.id}:`, err.message);
    }
  }

  return results;
}

module.exports = {
  REMINDER_WINDOW_MS,
  runAppointmentReminders,
};
