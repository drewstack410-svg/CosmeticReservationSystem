const { FieldValue, getFirestore } = require('firebase-admin/firestore');
const { getFirebaseAdmin } = require('../config/firebaseAdmin');

function notificationsCollection() {
  getFirebaseAdmin();
  return getFirestore().collection('notifications');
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

function serializeNotification(doc) {
  const data = doc.data() || {};
  return {
    id: doc.id,
    audience: data.audience || '',
    userId: data.userId || '',
    title: data.title || '',
    body: data.body || '',
    type: data.type || 'general',
    appointmentId: data.appointmentId || '',
    threadId: data.threadId || '',
    read: data.read === true,
    createdAt: serializeTimestamp(data.createdAt),
  };
}

function sortNotifications(items) {
  return [...items].sort((a, b) => {
    const aAt = a.createdAt ? new Date(a.createdAt).getTime() : 0;
    const bAt = b.createdAt ? new Date(b.createdAt).getTime() : 0;
    return bAt - aAt;
  });
}

async function createNotification({
  audience,
  userId = '',
  title,
  body,
  type = 'general',
  appointmentId = '',
  threadId = '',
  serviceId = '',
}) {
  const docRef = await notificationsCollection().add({
    audience: String(audience || '').trim(),
    userId: String(userId || '').trim(),
    title: String(title || '').trim(),
    body: String(body || '').trim(),
    type: String(type || 'general').trim(),
    appointmentId: String(appointmentId || '').trim(),
    threadId: String(threadId || '').trim(),
    serviceId: String(serviceId || '').trim(),
    read: false,
    createdAt: FieldValue.serverTimestamp(),
  });

  const notificationId = docRef.id;
  const audienceKey = String(audience || '').trim();
  const targetUserId = String(userId || '').trim();

  // In-app notification is stored above; also deliver via Firebase Cloud Messaging.
  if (audienceKey === 'customer' && targetUserId) {
    const { sendPushToUser } = require('./pushService');
    sendPushToUser(targetUserId, {
      title,
      body,
      data: {
        title,
        body,
        type,
        appointmentId,
        threadId,
        serviceId,
        notificationId,
      },
    }).catch((err) => {
      console.warn('Failed to send FCM push notification:', err.message);
    });
  }

  return notificationId;
}

function formatAppointmentSummary(appointment) {
  const service = appointment?.service || 'an appointment';
  const date = appointment?.date || '';
  const timeSlot = appointment?.timeSlot || '';
  const schedule = [date, timeSlot].filter(Boolean).join(' at ');
  return schedule ? `${service} on ${schedule}` : service;
}

async function notifyStaffNewAppointment(appointment, appointmentId) {
  const patient = appointment?.name || appointment?.email || 'A patient';
  const summary = formatAppointmentSummary(appointment);

  return createNotification({
    audience: 'staff',
    title: 'New appointment booked',
    body: `${patient} booked ${summary}.`,
    type: 'appointment_booked',
    appointmentId,
  });
}

async function notifyChatMessage({
  fromCustomer,
  customerId,
  customerName,
  senderName,
  preview,
  threadId,
}) {
  const body = preview || 'New message';

  if (fromCustomer) {
    return createNotification({
      audience: 'staff',
      title: `Message from ${customerName || 'a customer'}`,
      body,
      type: 'chat_message',
      threadId,
    });
  }

  const userId = String(customerId || '').trim();
  if (!userId) return null;

  return createNotification({
    audience: 'customer',
    userId,
    title: senderName ? `Message from ${senderName}` : 'New message from the clinic',
    body,
    type: 'chat_message',
    threadId,
  });
}

async function notifyCustomerAppointmentStatus(appointment, appointmentId, confirmed) {
  const userId = String(appointment?.userId || '').trim();
  if (!userId) return null;

  const summary = formatAppointmentSummary(appointment);

  return createNotification({
    audience: 'customer',
    userId,
    title: confirmed ? 'Appointment confirmed' : 'Appointment update',
    body: confirmed
      ? `Your ${summary} is confirmed. Please arrive on time.`
      : `Your ${summary} is pending review.`,
    type: confirmed ? 'appointment_confirmed' : 'appointment_pending',
    appointmentId,
  });
}

/**
 * In-app + push (+ email when SMTP is configured) when staff assigns a specialist.
 */
async function notifyCustomerDoctorAssigned(appointment, appointmentId) {
  const userId = String(appointment?.userId || '').trim();
  const doctor = String(appointment?.doctor || '').trim();
  if (!userId || !doctor) return null;

  const summary = formatAppointmentSummary(appointment);
  const title = 'Specialist assigned';
  const body = `We've assigned ${doctor} for your ${summary}. Your doctor and schedule are set.`;

  const notificationId = await createNotification({
    audience: 'customer',
    userId,
    title,
    body,
    type: 'appointment_doctor_assigned',
    appointmentId,
  });

  try {
    const { sendAppointmentDoctorAssignedEmail } = require('./emailService');
    await sendAppointmentDoctorAssignedEmail({
      email: appointment?.email,
      clientName: appointment?.name,
      doctor,
      service: appointment?.service,
      date: appointment?.date,
      timeSlot: appointment?.timeSlot,
    });
  } catch (err) {
    console.warn('Failed to send doctor-assigned email:', err.message);
  }

  return notificationId;
}

function formatPromoMoney(amount) {
  const value = Number(amount);
  if (!Number.isFinite(value)) return '';
  return `₱${value.toLocaleString('en-PH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function buildServicePromoCopy({
  serviceName,
  promoType,
  promoPrice,
  regularPrice,
  serviceCount = 1,
  serviceNames = [],
} = {}) {
  const label = String(promoType || '').trim();
  const sale = promoPrice != null && Number.isFinite(Number(promoPrice))
    ? Number(promoPrice)
    : null;
  const regular = Number(regularPrice);
  const hasSale = sale != null
    && Number.isFinite(regular)
    && regular > 0
    && sale < regular;

  const title = label || 'New clinic promo';
  let body;

  if (serviceCount > 1) {
    const preview = (serviceNames || []).filter(Boolean).slice(0, 3).join(', ');
    const more = serviceCount > 3 ? ` and ${serviceCount - 3} more` : '';
    const priceBit = hasSale ? ` Promo price from ${formatPromoMoney(sale)}.` : '';
    body = `${title} is now available on ${serviceCount} services${preview ? ` (${preview}${more})` : ''}.${priceBit} Open the app to book.`;
  } else {
    const name = String(serviceName || 'a service').trim() || 'a service';
    if (hasSale) {
      body = `${title} on ${name}: now ${formatPromoMoney(sale)} (was ${formatPromoMoney(regular)}). Open the app to book.`;
    } else {
      body = `${title} is available on ${name}. Open the app to book.`;
    }
  }

  return { title, body };
}

function isCustomerUser(user) {
  if (!user || user.archived === true) return false;
  const role = String(user.role || '').trim().toLowerCase();
  return !role || role === 'customer';
}

/**
 * In-app + FCM to every client when admin publishes a service promo.
 * Fire-and-forget friendly: returns counts after fan-out starts completing.
 */
async function notifyCustomersServicePromo(promo = {}) {
  const { title, body } = buildServicePromoCopy(promo);
  if (!title || !body) return { notified: 0 };

  const userModel = require('../models/user');
  const users = await userModel.findAll();
  const customers = users.filter(isCustomerUser);

  let notified = 0;
  await Promise.all(
    customers.map(async (customer) => {
      const userId = String(customer.id || customer.uid || '').trim();
      if (!userId) return;
      try {
        await createNotification({
          audience: 'customer',
          userId,
          title,
          body,
          type: 'service_promo',
        });
        notified += 1;
      } catch (err) {
        console.warn(`Promo notify failed for ${userId}:`, err.message);
      }
    }),
  );

  return { notified, title, body };
}

async function listNotificationsForUser({ userId, role }) {
  const roleKey = String(role || '').toLowerCase();
  const isCustomer = !roleKey || roleKey === 'customer';

  let snapshot;
  if (isCustomer) {
    snapshot = await notificationsCollection()
      .where('audience', '==', 'customer')
      .where('userId', '==', String(userId || '').trim())
      .get();
  } else {
    snapshot = await notificationsCollection()
      .where('audience', '==', 'staff')
      .get();
  }

  return sortNotifications(snapshot.docs.map(serializeNotification));
}

async function markNotificationRead({ id, userId, role }) {
  const docRef = notificationsCollection().doc(id);
  const existing = await docRef.get();
  if (!existing.exists) {
    const error = new Error('Notification not found');
    error.statusCode = 404;
    throw error;
  }

  const data = existing.data() || {};
  const roleKey = String(role || '').toLowerCase();
  const isCustomer = !roleKey || roleKey === 'customer';

  if (isCustomer) {
    if (data.audience !== 'customer' || data.userId !== String(userId || '').trim()) {
      const error = new Error('Not authorized to update this notification');
      error.statusCode = 403;
      throw error;
    }
  } else if (data.audience !== 'staff') {
    const error = new Error('Not authorized to update this notification');
    error.statusCode = 403;
    throw error;
  }

  await docRef.update({
    read: true,
    readAt: FieldValue.serverTimestamp(),
  });

  const updated = await docRef.get();
  return serializeNotification(updated);
}

async function markAllNotificationsRead({ userId, role }) {
  const roleKey = String(role || '').toLowerCase();
  const isCustomer = !roleKey || roleKey === 'customer';

  let snapshot;
  if (isCustomer) {
    snapshot = await notificationsCollection()
      .where('audience', '==', 'customer')
      .where('userId', '==', String(userId || '').trim())
      .where('read', '==', false)
      .get();
  } else {
    snapshot = await notificationsCollection()
      .where('audience', '==', 'staff')
      .where('read', '==', false)
      .get();
  }

  if (snapshot.empty) {
    return 0;
  }

  const batch = getFirestore().batch();
  snapshot.docs.forEach((doc) => {
    batch.update(doc.ref, {
      read: true,
      readAt: FieldValue.serverTimestamp(),
    });
  });
  await batch.commit();
  return snapshot.size;
}

/**
 * In-app + push (+ email when SMTP is configured) when a visit is within 24 hours.
 */
async function notifyCustomerAppointmentReminder(appointment, appointmentId) {
  const userId = String(appointment?.userId || '').trim();
  const email = String(appointment?.email || '').trim();
  if (!userId && !email) return null;

  const summary = formatAppointmentSummary(appointment);
  const title = 'Appointment reminder';
  const body = `Your ${summary} is within 24 hours. Please arrive on time.`;

  let notificationId = null;
  if (userId) {
    notificationId = await createNotification({
      audience: 'customer',
      userId,
      title,
      body,
      type: 'appointment_reminder_24h',
      appointmentId,
    });
  }

  try {
    const { sendAppointmentReminderEmail } = require('./emailService');
    await sendAppointmentReminderEmail({
      email,
      clientName: appointment?.name,
      service: appointment?.service,
      date: appointment?.date,
      timeSlot: appointment?.timeSlot,
      doctor: appointment?.doctor,
    });
  } catch (err) {
    console.warn('Failed to send appointment reminder email:', err.message);
  }

  return notificationId;
}

module.exports = {
  serializeNotification,
  sortNotifications,
  createNotification,
  notifyStaffNewAppointment,
  notifyChatMessage,
  notifyCustomerAppointmentStatus,
  notifyCustomerDoctorAssigned,
  notifyCustomerAppointmentReminder,
  notifyCustomersServicePromo,
  buildServicePromoCopy,
  listNotificationsForUser,
  markNotificationRead,
  markAllNotificationsRead,
};
