const { FieldValue, getFirestore } = require('firebase-admin/firestore');
const { getFirebaseAdmin } = require('../config/firebaseAdmin');
const {
  notifyCustomerAppointmentStatus,
  notifyCustomerDoctorAssigned,
} = require('../services/notificationService');
const {
  computeDiscount,
  resolveOriginalTotal,
} = require('../utils/appointmentDiscount');
const {
  isAllowedPaymentMethod,
  normalizePaymentMethod,
} = require('../utils/paymentMethods');
const {
  APPOINTMENT_STATUSES,
  normalizeAppointmentStatus,
  confirmedFromStatus,
} = require('../utils/appointmentStatus');
const {
  assertDoctorSlotAvailable,
  stampAppointmentReferences,
  backfillAppointmentReferences,
} = require('../services/appointmentPaymentFulfillment');
const {
  occupiesSlot,
  releaseSlot,
  moveSlot,
  listActiveHeldSlots,
  PAYMENT_HOLD_SECONDS,
} = require('../utils/slotConflict');
const {
  parseServiceNames,
  persistServiceRatings,
} = require('../utils/serviceRatings');

function appointmentsCollection() {
  getFirebaseAdmin();
  return getFirestore().collection('appointments');
}

function normalizeRole(role) {
  return String(role || '').trim().toLowerCase();
}

function isFrontDeskRole(role) {
  const key = normalizeRole(role);
  return key === 'admin' || key === 'staff' || key === 'receptionist';
}

function requireNonCustomer(req, res) {
  const role = normalizeRole(req.userProfile?.role);
  if (!role || role === 'customer') {
    res.status(403).json({
      success: false,
      error: 'Not authorized to manage appointments',
    });
    return false;
  }
  return true;
}

function requireFrontDesk(req, res, actionLabel = 'perform this action') {
  if (!isFrontDeskRole(req.userProfile?.role)) {
    res.status(403).json({
      success: false,
      error: `Only admin or receptionist can ${actionLabel}`,
    });
    return false;
  }
  return true;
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

function serializeAppointment(doc) {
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
    waiverAccepted: data.waiverAccepted === true,
    policyAccepted: data.policyAccepted === true,
    healthQuestionnaire: data.healthQuestionnaire && typeof data.healthQuestionnaire === 'object'
      ? data.healthQuestionnaire
      : null,
    status: normalizeAppointmentStatus(data.status, data.confirmed === true),
    confirmed: data.confirmed === true,
    isVip: data.isVip === true,
    rating: data.rating == null || !Number.isInteger(Number(data.rating))
      ? null
      : Number(data.rating),
    reviewComment: String(data.reviewComment || '').trim(),
    reviewedAt: serializeTimestamp(data.reviewedAt),
    createdAt: serializeTimestamp(data.createdAt),
  };
}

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

  return new Date(year, month - 1, day, hour, minute);
}

function sortAppointments(items) {
  return [...items].sort((a, b) => {
    const aAt = parseAppointmentDateTime(a);
    const bAt = parseAppointmentDateTime(b);
    if (aAt && bAt) return bAt.getTime() - aAt.getTime();
    return String(b.date || '').localeCompare(String(a.date || ''));
  });
}

async function listAppointments(req, res) {
  try {
    await backfillAppointmentReferences().catch((error) => {
      console.warn('Appointment link backfill skipped:', error.message);
    });
    const role = String(req.userProfile?.role || '').toLowerCase();
    const isCustomer = !role || role === 'customer';

    let items;
    if (isCustomer) {
      const uid = String(req.userId || '').trim();
      const email = String(
        req.userProfile?.email || req.auth?.email || '',
      ).trim();
      const queries = [];
      if (uid) {
        queries.push(
          appointmentsCollection().where('userId', '==', uid).get(),
        );
      }
      if (email) {
        queries.push(
          appointmentsCollection().where('email', '==', email).get(),
        );
      }
      const snapshots = queries.length
        ? await Promise.all(queries)
        : [];
      const byId = new Map();
      for (const snapshot of snapshots) {
        for (const doc of snapshot.docs) {
          byId.set(doc.id, serializeAppointment(doc));
        }
      }
      items = sortAppointments([...byId.values()]);
    } else {
      const snapshot = await appointmentsCollection().get();
      items = sortAppointments(snapshot.docs.map(serializeAppointment));
    }

    res.json({
      success: true,
      data: items,
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
}

/**
 * GET /api/appointments/booked-slots?doctor=&date=
 * Time slots already held on that date. Cancelled and rejected visits are left out
 * so the slot can be booked again. The first active booking wins.
 */
async function getBookedSlots(req, res) {
  try {
    const doctor = String(req.query.doctor || '').trim();
    const date = String(req.query.date || '').trim();
    if (!doctor || !date) {
      return res.status(400).json({
        success: false,
        error: 'doctor and date query params are required',
      });
    }

    const [snapshot, heldSlots] = await Promise.all([
      appointmentsCollection().where('date', '==', date).get(),
      listActiveHeldSlots(date),
    ]);

    const timeSlots = snapshot.docs
      .filter((doc) => occupiesSlot(doc.data()))
      .map((doc) => String(doc.data()?.timeSlot || '').trim())
      .filter(Boolean);

    res.json({
      success: true,
      data: {
        doctor,
        date,
        timeSlots: [...new Set([...timeSlots, ...heldSlots])],
        holdSeconds: PAYMENT_HOLD_SECONDS,
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
}

async function getAppointment(req, res) {
  try {
    const { id } = req.params;
    if (!id) {
      return res.status(400).json({ success: false, error: 'Appointment id is required' });
    }

    const docRef = appointmentsCollection().doc(id);
    const doc = await docRef.get();
    if (!doc.exists) {
      return res.status(404).json({ success: false, error: 'Appointment not found' });
    }

    const serialized = serializeAppointment(doc);
    const role = String(req.userProfile?.role || '').toLowerCase();
    const isCustomer = !role || role === 'customer';

    if (isCustomer) {
      if (serialized.userId !== req.userId) {
        return res.status(403).json({
          success: false,
          error: 'Not authorized to view this appointment',
        });
      }
    } else if (!requireNonCustomer(req, res)) {
      return;
    }

    res.json({
      success: true,
      data: serialized,
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
}

async function updateAppointment(req, res) {
  try {
    if (!requireNonCustomer(req, res)) return;

    const { id } = req.params;
    if (!id) {
      return res.status(400).json({ success: false, error: 'Appointment id is required' });
    }

    const docRef = appointmentsCollection().doc(id);
    const existing = await docRef.get();
    if (!existing.exists) {
      return res.status(404).json({ success: false, error: 'Appointment not found' });
    }

    const existingData = existing.data() || {};
    const updates = {};
    let statusChanged = false;
    let nextStatusForNotify = null;
    let doctorAssigned = false;

    if (req.body?.status != null) {
      if (!requireFrontDesk(req, res, 'update appointment status')) return;
      const nextStatus = String(req.body.status || '').trim().toLowerCase();
      if (!APPOINTMENT_STATUSES.includes(nextStatus)) {
        return res.status(400).json({
          success: false,
          error: `Invalid status. Use: ${APPOINTMENT_STATUSES.join(', ')}`,
        });
      }
      updates.status = nextStatus;
      updates.confirmed = confirmedFromStatus(nextStatus);
      statusChanged = true;
      nextStatusForNotify = nextStatus;
      if (nextStatus === 'completed') {
        updates.paymentStatus = 'paid';
        updates.balanceAmount = 0;
      }
    } else if (typeof req.body?.confirmed === 'boolean') {
      if (!requireFrontDesk(req, res, 'approve reservations')) return;
      const nextStatus = req.body.confirmed ? 'approved' : 'pending';
      updates.status = nextStatus;
      updates.confirmed = req.body.confirmed;
      statusChanged = true;
      nextStatusForNotify = nextStatus;
    }

    if (req.body?.date != null || req.body?.timeSlot != null) {
      if (!requireFrontDesk(req, res, 'reschedule appointments')) return;
      const nextDate = req.body?.date != null
        ? String(req.body.date || '').trim()
        : String(existingData.date || '').trim();
      const nextTimeSlot = req.body?.timeSlot != null
        ? String(req.body.timeSlot || '').trim()
        : String(existingData.timeSlot || '').trim();
      if (!nextDate || !nextTimeSlot) {
        return res.status(400).json({
          success: false,
          error: 'Date and time slot are required to reschedule',
        });
      }
      updates.date = nextDate;
      updates.timeSlot = nextTimeSlot;
      if (req.body?.status == null && typeof req.body?.confirmed !== 'boolean') {
        updates.status = 'reschedule';
        updates.confirmed = confirmedFromStatus('reschedule');
        statusChanged = true;
        nextStatusForNotify = 'reschedule';
      }
    }

    if (req.body?.doctor != null) {
      if (!requireFrontDesk(req, res, 'assign a specialist')) return;
      const nextDoctor = String(req.body.doctor || '').trim();
      if (!nextDoctor) {
        return res.status(400).json({
          success: false,
          error: 'Specialist name is required',
        });
      }
      const checkDate = updates.date || String(existingData.date || '').trim();
      const checkSlot = updates.timeSlot || String(existingData.timeSlot || '').trim();
      try {
        await assertDoctorSlotAvailable(nextDoctor, checkDate, checkSlot);
      } catch (err) {
        return res.status(err.statusCode || 409).json({
          success: false,
          error: err.message || 'Specialist is unavailable for this schedule',
        });
      }
      const linkedDoctor = await stampAppointmentReferences({
        doctor: nextDoctor,
        date: checkDate,
        timeSlot: checkSlot,
      });
      const sameTime = await appointmentsCollection()
        .where('date', '==', checkDate)
        .get();
      const doctorConflict = sameTime.docs.find((doc) => {
        if (doc.id === id || !occupiesSlot(doc.data())) return false;
        const data = doc.data() || {};
        if (String(data.timeSlot || '').trim() !== checkSlot) return false;
        if (linkedDoctor.doctorId && data.doctorId) return data.doctorId === linkedDoctor.doctorId;
        return String(data.doctor || '').trim().toLowerCase() === nextDoctor.toLowerCase();
      });
      if (doctorConflict) {
        return res.status(409).json({
          success: false,
          error: 'This specialist is already booked for that time',
        });
      }
      const previousDoctor = String(existingData.doctor || '').trim();
      updates.doctor = linkedDoctor.doctor || nextDoctor;
      updates.doctorId = linkedDoctor.doctorId || FieldValue.delete();
      doctorAssigned = updates.doctor !== previousDoctor;
    }

    if (req.body?.adminRemark != null) {
      if (!requireFrontDesk(req, res, 'update appointment remarks')) return;
      const statusForRemark = updates.status
        || normalizeAppointmentStatus(existingData.status, existingData.confirmed === true);
      if (statusForRemark !== 'completed') {
        return res.status(400).json({
          success: false,
          error: 'Remarks can only be entered when the appointment is completed',
        });
      }
      updates.adminRemark = String(req.body.adminRemark || '').trim().slice(0, 1000);
      updates.adminRemarkUpdatedAt = FieldValue.serverTimestamp();
      updates.adminRemarkUpdatedBy = String(req.userId || '').trim();
    }

    if (req.body?.paymentMethod != null) {
      if (!requireFrontDesk(req, res, 'record payment methods')) return;
      const method = normalizePaymentMethod(req.body.paymentMethod);
      if (!isAllowedPaymentMethod(method)) {
        return res.status(400).json({
          success: false,
          error: 'Invalid payment method',
        });
      }
      updates.paymentMethod = method;
      if (req.body?.paymentStatus != null) {
        updates.paymentStatus = String(req.body.paymentStatus || '').trim().toLowerCase() || 'paid';
      } else {
        updates.paymentStatus = 'paid';
      }
    } else if (req.body?.paymentStatus != null) {
      if (!requireFrontDesk(req, res, 'update payment status')) return;
      updates.paymentStatus = String(req.body.paymentStatus || '').trim().toLowerCase();
    }

    // Fully paid (this request) → Completed, unless status was set explicitly.
    if (
      req.body?.status == null
      && updates.paymentStatus === 'paid'
      && (updates.balanceAmount != null
        ? Number(updates.balanceAmount) || 0
        : Number(existingData.balanceAmount) || 0) <= 0
    ) {
      updates.status = 'completed';
      updates.confirmed = true;
      statusChanged = true;
      nextStatusForNotify = 'completed';
    }

    const clearDiscount = req.body?.clearDiscount === true;
    const wantsDiscount = req.body?.discountType != null
      || req.body?.discountValue != null
      || req.body?.discountNote != null;

    if (clearDiscount) {
      const original = resolveOriginalTotal(existingData);
      updates.totalAmount = original;
      updates.originalTotalAmount = FieldValue.delete();
      updates.discountType = FieldValue.delete();
      updates.discountValue = FieldValue.delete();
      updates.discountAmount = FieldValue.delete();
      updates.discountNote = FieldValue.delete();
      updates.discountAppliedAt = FieldValue.delete();
      updates.discountAppliedBy = FieldValue.delete();
    } else if (wantsDiscount) {
      const computed = computeDiscount({
        originalTotal: resolveOriginalTotal(existingData),
        discountType: req.body.discountType,
        discountValue: req.body.discountValue,
      });
      updates.originalTotalAmount = computed.originalTotalAmount;
      updates.discountType = computed.discountType;
      updates.discountValue = computed.discountValue;
      updates.discountAmount = computed.discountAmount;
      updates.totalAmount = computed.totalAmount;
      updates.discountNote = String(req.body.discountNote || '').trim().slice(0, 500);
      updates.discountAppliedAt = FieldValue.serverTimestamp();
      updates.discountAppliedBy = String(req.userId || '').trim();
    }

    if (!Object.keys(updates).length) {
      return res.status(400).json({ success: false, error: 'No valid fields to update' });
    }

    const nextStatus = updates.status
      || normalizeAppointmentStatus(existingData.status, existingData.confirmed === true);
    const nextDate = String(updates.date || existingData.date || '').trim();
    const nextTimeSlot = String(updates.timeSlot || existingData.timeSlot || '').trim();
    const prevDate = String(existingData.date || '').trim();
    const prevTimeSlot = String(existingData.timeSlot || '').trim();
    const stillOccupies = occupiesSlot({
      status: nextStatus,
      confirmed: updates.confirmed != null ? updates.confirmed : existingData.confirmed,
    });

    try {
      if (!stillOccupies) {
        if (occupiesSlot(existingData)) {
          await releaseSlot(prevDate, prevTimeSlot, id);
        }
      } else if (nextDate !== prevDate || nextTimeSlot !== prevTimeSlot) {
        await moveSlot({
          appointmentId: id,
          fromDate: prevDate,
          fromTimeSlot: prevTimeSlot,
          toDate: nextDate,
          toTimeSlot: nextTimeSlot,
        });
      }
    } catch (err) {
      return res.status(err.statusCode || 409).json({
        success: false,
        error: err.message || 'This time is already booked. Choose another slot.',
      });
    }

    updates.updatedAt = FieldValue.serverTimestamp();
    await docRef.update(updates);
    const updated = await docRef.get();
    const serialized = serializeAppointment(updated);

    if (doctorAssigned) {
      try {
        await notifyCustomerDoctorAssigned(serialized, id);
      } catch (err) {
        console.warn('Failed to notify doctor assignment:', err.message);
      }
    }

    if (statusChanged && nextStatusForNotify) {
      try {
        await notifyCustomerAppointmentStatus(
          serialized,
          id,
          confirmedFromStatus(nextStatusForNotify),
        );
      } catch (err) {
        console.warn('Failed to notify appointment status:', err.message);
      }
    }

    res.json({
      success: true,
      data: serialized,
    });
  } catch (err) {
    const status = err.status || err.statusCode || 500;
    res.status(status).json({ success: false, error: err.message });
  }
}

async function submitReview(req, res) {
  try {
    const role = String(req.userProfile?.role || '').toLowerCase();
    if (role && role !== 'customer') {
      return res.status(403).json({
        success: false,
        error: 'Only the client can leave a review',
      });
    }

    const { id } = req.params;
    const docRef = appointmentsCollection().doc(id);
    const existing = await docRef.get();
    if (!existing.exists) {
      return res.status(404).json({ success: false, error: 'Appointment not found' });
    }

    const data = existing.data() || {};
    if (String(data.userId || '') !== String(req.userId || '')) {
      return res.status(403).json({
        success: false,
        error: 'Not authorized to review this appointment',
      });
    }

    const status = normalizeAppointmentStatus(data.status, data.confirmed === true);
    if (status !== 'completed') {
      return res.status(400).json({
        success: false,
        error: 'You can rate a visit after the procedure is completed',
      });
    }

    if (data.rating != null) {
      return res.status(409).json({
        success: false,
        error: 'You already left a review for this visit',
      });
    }

    const rating = Number(req.body?.rating);
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      return res.status(400).json({
        success: false,
        error: 'Choose a rating from 1 to 5 stars',
      });
    }

    const reviewComment = String(req.body?.comment || req.body?.reviewComment || '').trim();
    if (reviewComment.length > 1000) {
      return res.status(400).json({
        success: false,
        error: 'Comment must be 1000 characters or less',
      });
    }

    await docRef.update({
      rating,
      reviewComment,
      reviewedAt: new Date(),
    });

    try {
      await persistServiceRatings(parseServiceNames(data.service));
    } catch (ratingErr) {
      console.error('Failed to refresh service ratings:', ratingErr.message);
    }

    const updated = await docRef.get();
    res.json({ success: true, data: serializeAppointment(updated) });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
}

function publicClientName(name) {
  const parts = String(name || '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (!parts.length) return 'Client';
  if (parts.length === 1) return parts[0];
  const last = parts[parts.length - 1];
  return `${parts[0]} ${last.charAt(0).toUpperCase()}.`;
}

/**
 * GET /api/appointments/reviews — public testimonials for the landing page.
 */
async function listPublicReviews(req, res) {
  try {
    const limitRaw = Number(req.query.limit);
    const limit = Number.isFinite(limitRaw)
      ? Math.min(Math.max(Math.floor(limitRaw), 1), 24)
      : 12;

    const snapshot = await appointmentsCollection()
      .where('status', '==', 'completed')
      .get();

    const reviews = snapshot.docs
      .map((doc) => {
        const data = doc.data() || {};
        const rating = Number(data.rating);
        if (!Number.isInteger(rating) || rating < 1 || rating > 5) return null;
        const comment = String(data.reviewComment || '').trim();
        return {
          id: doc.id,
          rating,
          comment,
          service: String(data.service || '').trim(),
          clientName: publicClientName(data.name),
          reviewedAt: serializeTimestamp(data.reviewedAt) || serializeTimestamp(data.createdAt),
        };
      })
      .filter(Boolean)
      .sort((a, b) => {
        const aTime = a.reviewedAt ? Date.parse(a.reviewedAt) : 0;
        const bTime = b.reviewedAt ? Date.parse(b.reviewedAt) : 0;
        if (bTime !== aTime) return bTime - aTime;
        return b.rating - a.rating;
      })
      .slice(0, limit);

    res.json({ success: true, data: reviews });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
}

module.exports = {
  listAppointments,
  listPublicReviews,
  getBookedSlots,
  getAppointment,
  updateAppointment,
  submitReview,
};
