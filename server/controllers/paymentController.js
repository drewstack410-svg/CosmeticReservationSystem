const paymongo = require('../utils/paymongo');
const {
  extractPaymentIntentId,
  getEventType,
  verifyPaymongoSignature,
} = require('../utils/paymongoWebhook');

const PAYMONGO_PAID_EVENTS = new Set([
  'payment.paid',
  'payment_intent.succeeded',
  'qr.paid',
]);

const PAYMONGO_FAILED_EVENTS = new Set([
  'payment.failed',
  'qr.expired',
  'qrph.expired',
]);
const {
  fulfillAppointmentPayment,
  createCashAppointment,
} = require('../services/appointmentPaymentFulfillment');
const {
  fulfillVipMembershipPayment,
} = require('../services/vipMembershipFulfillment');
const companyModel = require('../models/company');
const {
  isAllowedPaymentMethod,
  normalizePaymentMethod,
} = require('../utils/paymentMethods');
const {
  assertSingleServicePerReservation,
} = require('../utils/bookingLimits');
const {
  assertTimeSlotOpen,
  acquirePaymentHold,
  releasePaymentHold,
  PAYMENT_HOLD_SECONDS,
} = require('../utils/slotConflict');
const userModel = require('../models/user');
const {
  assertWaiverAndPolicy,
  needsHealthQuestionnaire,
  normalizeHealthQuestionnaire,
} = require('../utils/bookingConsent');

async function resolveBookingConsent(booking, userId) {
  assertWaiverAndPolicy(booking);
  const user = userId ? await userModel.findById(userId) : null;
  let healthQuestionnaire = user?.healthQuestionnaire || null;
  if (needsHealthQuestionnaire(user)) {
    healthQuestionnaire = normalizeHealthQuestionnaire(booking.healthQuestionnaire);
    if (userId) {
      const allergy = healthQuestionnaire.answers.find(
        (item) => item.id === 'allergy' && item.answer === 'yes',
      );
      const profileUpdate = { healthQuestionnaire };
      if (allergy?.details) profileUpdate.allergies = allergy.details;
      await userModel.update(userId, profileUpdate);
    }
  }
  return {
    waiverAccepted: true,
    policyAccepted: true,
    healthQuestionnaire,
  };
}

function getAppUrl() {
  const appUrl = String(process.env.APP_URL || '').trim();
  if (appUrl) return appUrl.replace(/\/$/, '');

  const clientOrigin = String(process.env.CLIENT_URL || process.env.CLIENT_ORIGIN || '')
    .split(',')
    .map((value) => value.trim())
    .find(Boolean);

  return (clientOrigin || 'http://localhost:5173').replace(/\/$/, '');
}

function buildAppointmentMetadata(req, booking) {
  const totalAmount = Number(booking.totalAmount) || 0;
  let reservationFee = Number(booking.reservationFee);
  if (!Number.isFinite(reservationFee) || reservationFee < 0) reservationFee = 0;
  if (totalAmount > 0 && reservationFee > totalAmount) reservationFee = totalAmount;
  return {
    checkoutType: 'appointment',
    userId: req.userId,
    doctor: String(booking.doctor || '').trim(),
    date: String(booking.date || '').trim(),
    timeSlot: String(booking.timeSlot || '').trim(),
    service: String(booking.service || '').trim(),
    email: String(booking.email || '').trim(),
    name: String(booking.name || '').trim(),
    totalAmount: String(totalAmount),
    reservationFee: String(reservationFee),
    paymentMethodType: paymongo.normalizePaymentMethodType(booking.paymentMethodType),
    source: 'reserved',
    waiverAccepted: booking.waiverAccepted === true ? 'true' : 'false',
    policyAccepted: booking.policyAccepted === true ? 'true' : 'false',
  };
}

async function verifyPaymentIntentForUser(paymentIntentId, userId) {
  const intent = await paymongo.getPaymentIntent(paymentIntentId);
  const metadataUserId = String(intent.metadata?.userId || '');
  if (!metadataUserId || metadataUserId !== userId) {
    const error = new Error('Payment does not belong to this account');
    error.statusCode = 403;
    throw error;
  }
  return intent;
}

async function getConfig(req, res) {
  try {
    const publicKey = String(process.env.PAYMONGO_PUBLIC_KEY || '').trim();
    res.json({
      success: true,
      data: {
        publicKey,
        currency: 'PHP',
        paymentMethods: ['gcash', 'paymaya', 'qrph'],
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
}

async function createVipMembershipIntent(req, res) {
  try {
    if (req.userProfile?.isVip === true) {
      return res.status(400).json({
        success: false,
        error: 'You are already a VIP member',
      });
    }

    const company = await companyModel.findDefault();
    const vipFee = Number(company?.profile?.vipFee);
    if (!Number.isFinite(vipFee) || vipFee <= 0) {
      return res.status(400).json({
        success: false,
        error: 'VIP membership is not available right now',
      });
    }

    const amountCentavos = paymongo.pesosToCentavos(vipFee);
    const name = String(req.body?.name || req.userProfile?.displayName || req.userProfile?.name || '').trim();
    const email = String(req.body?.email || req.userProfile?.email || '').trim();

    const intent = await paymongo.createPaymentIntent({
      amountCentavos,
      metadata: {
        checkoutType: 'vip_membership',
        userId: req.userId,
        vipFee: String(vipFee),
        name,
        email,
        paymentMethodType: 'qrph',
      },
      description: `VIP membership · ₱${vipFee}`,
      paymentMethodAllowed: ['gcash', 'paymaya', 'qrph'],
    });

    res.json({
      success: true,
      data: {
        ...intent,
        amountCentavos,
        currency: 'PHP',
        vipFee,
      },
    });
  } catch (err) {
    const status = err.statusCode
      || (err.message.includes('not configured') ? 503 : 400);
    res.status(status).json({ success: false, error: err.message });
  }
}

async function finalizeVipMembershipPayment(req, res) {
  try {
    const paymentIntentId =
      req.body?.paymentIntentId || req.query?.payment_intent_id || req.query?.paymentIntentId;

    if (!paymentIntentId) {
      return res.status(400).json({ success: false, error: 'paymentIntentId is required' });
    }

    const intent = await verifyPaymentIntentForUser(paymentIntentId, req.userId);
    if (String(intent.metadata?.checkoutType || '') !== 'vip_membership') {
      return res.status(400).json({
        success: false,
        error: 'Not a VIP membership payment',
      });
    }
    if (intent.status !== 'succeeded') {
      return res.status(409).json({
        success: false,
        error: `Payment is not completed yet (${intent.status})`,
        data: { status: intent.status },
      });
    }

    const result = await fulfillVipMembershipPayment({ paymentIntentId, intent });

    res.json({
      success: true,
      data: {
        paymentIntentId,
        status: intent.status,
        ...result,
      },
    });
  } catch (err) {
    const status = err.statusCode || 400;
    res.status(status).json({ success: false, error: err.message });
  }
}

async function createAppointmentIntent(req, res) {
  try {
    const booking = req.body || {};
    await resolveBookingConsent(booking, req.userId);
    const metadata = buildAppointmentMetadata(req, booking);
    assertSingleServicePerReservation(metadata.service);
    await assertTimeSlotOpen({
      date: metadata.date,
      timeSlot: metadata.timeSlot,
      allowHoldForUserId: req.userId,
    });
    const totalAmount = Number(metadata.totalAmount) || 0;
    const reservationFee = Number(metadata.reservationFee) || 0;
    // Charge reservation fee when set; otherwise charge full service total.
    const chargePesos = reservationFee > 0 ? reservationFee : totalAmount;
    const amountCentavos = paymongo.pesosToCentavos(chargePesos);

    const intent = await paymongo.createPaymentIntent({
      amountCentavos,
      metadata,
      description: reservationFee > 0
        ? `Reservation fee · ${metadata.service || 'Cosmetic Reservation System'}`
        : `Appointment · ${metadata.service || 'Cosmetic Reservation System'}`,
      paymentMethodAllowed: ['gcash', 'paymaya', 'qrph'],
    });

    let hold = null;
    try {
      hold = await acquirePaymentHold({
        date: metadata.date,
        timeSlot: metadata.timeSlot,
        userId: req.userId,
        paymentIntentId: intent.paymentIntentId,
      });
    } catch (holdErr) {
      // Slot taken between assert and hold — surface conflict to client.
      throw holdErr;
    }

    res.json({
      success: true,
      data: {
        ...intent,
        amountCentavos,
        currency: 'PHP',
        reservationFee,
        totalAmount,
        holdSeconds: hold?.holdSeconds || PAYMENT_HOLD_SECONDS,
        holdExpiresAt: hold?.holdExpiresAt || null,
      },
    });
  } catch (err) {
    const status = err.statusCode
      || (err.message.includes('not configured') ? 503 : 400);
    res.status(status).json({ success: false, error: err.message });
  }
}

async function payAppointment(req, res) {
  try {
    const {
      paymentIntentId,
      paymentMethodType,
      billing,
      doctor,
      date,
      timeSlot,
      service,
      email,
      name,
    } = req.body || {};

    if (!paymentIntentId) {
      return res.status(400).json({ success: false, error: 'paymentIntentId is required' });
    }

    await verifyPaymentIntentForUser(paymentIntentId, req.userId);

    const { paymentMethodId, paymentMethodType: normalizedType } =
      await paymongo.createPaymentMethod({
        type: paymentMethodType,
        billing,
        expirySeconds: PAYMENT_HOLD_SECONDS,
      });

    const source = String(req.body?.source || 'mobile').trim().toLowerCase() === 'web'
      ? 'web'
      : 'mobile';
    const returnUrl = `${getAppUrl()}/payment/return?source=${source}`;
    const attached = await paymongo.attachPaymentMethod({
      paymentIntentId,
      paymentMethodId,
      returnUrl,
    });

    res.json({
      success: true,
      data: {
        paymentIntentId: attached.paymentIntentId,
        status: attached.status,
        redirectUrl: attached.redirectUrl,
        qrImageUrl: attached.qrImageUrl,
        paymentMethodType: normalizedType,
        booking: {
          doctor,
          date,
          timeSlot,
          service,
          email,
          name,
        },
      },
    });
  } catch (err) {
    const status = err.statusCode || 400;
    res.status(status).json({ success: false, error: err.message });
  }
}

function isStaffRole(role) {
  const key = String(role || '').trim().toLowerCase();
  return Boolean(key) && key !== 'customer';
}

async function bookCashAppointment(req, res) {
  try {
    const {
      doctor,
      date,
      timeSlot,
      service,
      email,
      name,
      totalAmount,
      phone,
    } = req.body || {};

    if (!date || !timeSlot || !service || !email || !name) {
      return res.status(400).json({
        success: false,
        error: 'date, timeSlot, service, email, and name are required',
      });
    }

    const isVip = req.userProfile?.isVip === true;
    const consent = await resolveBookingConsent(req.body || {}, req.userId);

    const result = await createCashAppointment({
      userId: req.userId,
      doctor: String(doctor || '').trim(),
      date,
      timeSlot,
      service,
      email,
      name,
      totalAmount,
      phone,
      isVip,
      source: 'reserved',
      ...consent,
    });

    res.json({
      success: true,
      data: {
        appointmentId: result.appointmentId,
        paymentMethod: 'cash',
        paymentStatus: result.paymentStatus || 'pending',
        isVip,
        ...result,
      },
    });
  } catch (err) {
    const status = err.statusCode || 400;
    res.status(status).json({ success: false, error: err.message });
  }
}

/**
 * Staff POS / walk-in booking — book on behalf of a customer (or guest) and take cash.
 * POST /api/payments/appointment/pos
 */
async function bookPosAppointment(req, res) {
  try {
    if (!isStaffRole(req.userProfile?.role)) {
      return res.status(403).json({
        success: false,
        error: 'Only staff can create POS transactions',
      });
    }

    const {
      customerUserId,
      doctor,
      date,
      timeSlot,
      service,
      email,
      name,
      totalAmount,
      phone,
      paymentMethod = 'cash',
      confirmed = true,
      isVip = false,
    } = req.body || {};

    if (!doctor || !date || !timeSlot || !service || !email || !name) {
      return res.status(400).json({
        success: false,
        error: 'doctor, date, timeSlot, service, email, and name are required',
      });
    }

    const method = normalizePaymentMethod(paymentMethod) || 'cash';
    const customerId = String(customerUserId || '').trim();
    const consent = await resolveBookingConsent(req.body || {}, customerId);
    if (!isAllowedPaymentMethod(method)) {
      return res.status(400).json({
        success: false,
        error: 'Invalid payment method',
      });
    }

    const result = await createCashAppointment({
      userId: String(customerUserId || '').trim(),
      doctor,
      date,
      timeSlot,
      service,
      email,
      name,
      totalAmount,
      phone,
      paymentMethod: method,
      paymentStatus: 'paid',
      confirmed,
      isVip: isVip === true,
      bookedBy: req.userId,
      source: 'walk-in',
      ...consent,
    });

    res.json({
      success: true,
      data: {
        appointmentId: result.appointmentId,
        paymentMethod: method,
        paymentStatus: result.paymentStatus || 'paid',
        source: 'walk-in',
        ...result,
      },
    });
  } catch (err) {
    const status = err.statusCode || 400;
    res.status(status).json({ success: false, error: err.message });
  }
}

/**
 * Staff POS — create a PayMongo QR Ph checkout for the full amount.
 * POST /api/payments/appointment/pos/qr
 * @see https://docs.paymongo.com/docs/payment-acceptance-qr-ph-api
 */
async function createPosQrCheckout(req, res) {
  try {
    if (!isStaffRole(req.userProfile?.role)) {
      return res.status(403).json({
        success: false,
        error: 'Only staff can create POS QR payments',
      });
    }

    const {
      totalAmount,
      name = '',
      email = '',
      phone = '',
      service = '',
    } = req.body || {};

    assertSingleServicePerReservation(service);

    const amountPesos = Number(totalAmount);
    if (!Number.isFinite(amountPesos) || amountPesos <= 0) {
      return res.status(400).json({
        success: false,
        error: 'totalAmount must be greater than 0',
      });
    }

    const amountCentavos = paymongo.pesosToCentavos(amountPesos);
    const checkout = await paymongo.createQrPhCheckout({
      amountCentavos,
      description: `POS · ${String(service || 'Cosmetic Reservation System').trim() || 'Cosmetic Reservation System'}`,
      metadata: {
        checkoutType: 'pos_qr',
        bookedBy: String(req.userId || ''),
        name: String(name || '').trim(),
        email: String(email || '').trim(),
        phone: String(phone || '').trim(),
        service: String(service || '').trim(),
        totalAmount: String(amountPesos),
        source: 'walk-in',
      },
    });

    res.json({
      success: true,
      data: {
        paymentIntentId: checkout.paymentIntentId,
        clientKey: checkout.clientKey,
        status: checkout.status,
        amount: amountPesos,
        amountCentavos: checkout.amount,
        currency: 'PHP',
        qrImageUrl: checkout.qrImageUrl,
      },
    });
  } catch (err) {
    const status = err.statusCode || 400;
    res.status(status).json({ success: false, error: err.message });
  }
}

/**
 * Poll PayMongo QR Ph payment intent status (POS staff or owning customer).
 * GET /api/payments/appointment/qr/:paymentIntentId
 * GET /api/payments/appointment/pos/qr/:paymentIntentId
 */
async function getQrPaymentStatus(req, res) {
  try {
    const paymentIntentId = String(req.params.paymentIntentId || '').trim();
    if (!paymentIntentId) {
      return res.status(400).json({
        success: false,
        error: 'paymentIntentId is required',
      });
    }

    const intent = await paymongo.getPaymentIntent(paymentIntentId);
    const checkoutType = String(intent.metadata?.checkoutType || '').trim();
    const isStaff = isStaffRole(req.userProfile?.role);
    const owns = String(intent.metadata?.userId || '') === String(req.userId || '');
    const bookedBy = String(intent.metadata?.bookedBy || '') === String(req.userId || '');

    if (!isStaff && !owns && !bookedBy) {
      return res.status(403).json({
        success: false,
        error: 'Not allowed to check this payment',
      });
    }

    if (
      checkoutType
      && checkoutType !== 'pos_qr'
      && checkoutType !== 'appointment'
      && checkoutType !== 'vip_membership'
      && !owns
      && !bookedBy
    ) {
      return res.status(403).json({
        success: false,
        error: 'Not a QR appointment payment',
      });
    }

    res.json({
      success: true,
      data: {
        paymentIntentId: intent.paymentIntentId,
        status: intent.status,
        amount: Number(intent.amount || 0) / 100,
        qrImageUrl: intent.qrImageUrl,
        paid: intent.status === 'succeeded',
        checkoutType,
      },
    });
  } catch (err) {
    const status = err.statusCode || 400;
    res.status(status).json({ success: false, error: err.message });
  }
}

/** @deprecated Prefer getQrPaymentStatus — kept as POS alias. */
async function getPosQrStatus(req, res) {
  return getQrPaymentStatus(req, res);
}

async function finalizeAppointmentPayment(req, res) {
  try {
    const paymentIntentId =
      req.body?.paymentIntentId || req.query?.payment_intent_id || req.query?.paymentIntentId;

    if (!paymentIntentId) {
      return res.status(400).json({ success: false, error: 'paymentIntentId is required' });
    }

    const intent = await verifyPaymentIntentForUser(paymentIntentId, req.userId);
    if (intent.status !== 'succeeded') {
      return res.status(409).json({
        success: false,
        error: `Payment is not completed yet (${intent.status})`,
        data: { status: intent.status },
      });
    }

    const result = await fulfillAppointmentPayment({
      paymentIntentId,
      intent,
      paymentMethodType: req.body?.paymentMethodType,
    });

    res.json({
      success: true,
      data: {
        paymentIntentId,
        status: intent.status,
        ...result,
      },
    });
  } catch (err) {
    const status = err.statusCode || 400;
    res.status(status).json({ success: false, error: err.message });
  }
}

async function handlePaymongoWebhook(req, res) {
  const secret = String(process.env.PAYMONGO_WEBHOOK_SECRET || '').trim();
  const signature = req.headers['paymongo-signature'];
  const rawBody = req.body;

  if (!Buffer.isBuffer(rawBody)) {
    return res.status(400).send('Invalid webhook body');
  }

  if (!secret) {
    console.error('PayMongo webhook rejected: PAYMONGO_WEBHOOK_SECRET is not set');
    return res.status(503).send('Webhook is not configured');
  }

  if (!verifyPaymongoSignature(rawBody.toString('utf8'), signature, secret)) {
    return res.status(401).send('Invalid signature');
  }

  res.status(200).send('ok');

  try {
    const event = JSON.parse(rawBody.toString('utf8'));
    const eventType = getEventType(event);
    const paymentIntentId = extractPaymentIntentId(event);

    if (PAYMONGO_FAILED_EVENTS.has(eventType)) {
      console.warn('PayMongo payment/QR not completed:', eventType, paymentIntentId || '');
      if (paymentIntentId) {
        try {
          const intent = await paymongo.getPaymentIntent(paymentIntentId);
          const meta = intent.metadata || {};
          await releasePaymentHold({
            date: meta.date,
            timeSlot: meta.timeSlot,
            paymentIntentId,
            userId: meta.userId,
          });
        } catch (releaseErr) {
          console.warn('Failed to release slot hold after QR expiry:', releaseErr.message);
        }
      }
      return;
    }

    if (!PAYMONGO_PAID_EVENTS.has(eventType)) {
      return;
    }

    if (!paymentIntentId) {
      // qr.paid payloads are QR resources and may not include a Payment Intent id.
      console.warn('PayMongo paid event without payment_intent_id:', eventType);
      return;
    }

    const intent = await paymongo.getPaymentIntent(paymentIntentId);
    if (intent.status === 'succeeded') {
      const meta = intent.metadata || {};
      if (String(meta.checkoutType || '') === 'vip_membership') {
        await fulfillVipMembershipPayment({ paymentIntentId, intent });
      } else {
        await fulfillAppointmentPayment({ paymentIntentId, intent });
        await releasePaymentHold({
          date: meta.date,
          timeSlot: meta.timeSlot,
          paymentIntentId,
          userId: meta.userId,
        }).catch(() => {});
      }
    }
  } catch (err) {
    console.error('PayMongo webhook processing failed:', err.message);
  }
}

module.exports = {
  getConfig,
  createAppointmentIntent,
  createVipMembershipIntent,
  finalizeVipMembershipPayment,
  payAppointment,
  bookCashAppointment,
  bookPosAppointment,
  createPosQrCheckout,
  getPosQrStatus,
  getQrPaymentStatus,
  finalizeAppointmentPayment,
  handlePaymongoWebhook,
};
