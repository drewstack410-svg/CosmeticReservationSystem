const PAYMONGO_API = 'https://api.paymongo.com/v1';

function getSecretKey() {
  const key = String(process.env.PAYMONGO_SECRET_KEY || '').trim();
  if (!key) {
    throw new Error('PayMongo is not configured');
  }
  return key;
}

function getAuthHeader() {
  return `Basic ${Buffer.from(getSecretKey()).toString('base64')}`;
}

async function paymongoRequest(path, options = {}) {
  const response = await fetch(`${PAYMONGO_API}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      Authorization: getAuthHeader(),
      ...(options.headers || {}),
    },
  });

  const json = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message =
      json?.errors?.[0]?.detail ||
      json?.errors?.[0]?.title ||
      'PayMongo request failed';
    throw new Error(message);
  }

  return json.data;
}

function normalizePaymentMethodType(type) {
  const normalized = String(type || '').trim().toLowerCase();
  if (normalized === 'maya' || normalized === 'paymaya') {
    return 'paymaya';
  }
  if (normalized === 'gcash') {
    return 'gcash';
  }
  if (normalized === 'qrph' || normalized === 'qr' || normalized === 'qr_ph') {
    return 'qrph';
  }
  return '';
}

async function createPaymentIntent({
  amountCentavos,
  metadata,
  description,
  paymentMethodAllowed,
}) {
  const allowed = Array.isArray(paymentMethodAllowed) && paymentMethodAllowed.length
    ? paymentMethodAllowed
    : ['gcash', 'paymaya', 'qrph'];

  const data = await paymongoRequest('/payment_intents', {
    method: 'POST',
    body: JSON.stringify({
      data: {
        attributes: {
          amount: amountCentavos,
          currency: 'PHP',
          payment_method_allowed: allowed,
          capture_type: 'automatic',
          description: description || 'Appointment payment',
          metadata,
        },
      },
    }),
  });

  return {
    paymentIntentId: data.id,
    clientKey: data.attributes.client_key,
    status: data.attributes.status,
    amount: data.attributes.amount,
  };
}

async function createPaymentMethod({ type, billing, expirySeconds }) {
  const paymentType = normalizePaymentMethodType(type);
  if (!paymentType) {
    throw new Error('Unsupported payment method');
  }

  const attributes = { type: paymentType };
  if (paymentType !== 'qrph') {
    attributes.billing = {
      name: String(billing?.name || '').trim(),
      email: String(billing?.email || '').trim(),
      phone: String(billing?.phone || '').trim(),
    };
  }

  // QR Ph: 10-minute window matches the clinic slot hold (first-come booking).
  if (paymentType === 'qrph') {
    const seconds = Number(expirySeconds);
    attributes.expiry_seconds = Number.isFinite(seconds) && seconds >= 60
      ? Math.min(9000, Math.round(seconds))
      : 600;
  }

  const data = await paymongoRequest('/payment_methods', {
    method: 'POST',
    body: JSON.stringify({ data: { attributes } }),
  });

  return { paymentMethodId: data.id, paymentMethodType: paymentType };
}

async function attachPaymentMethod({
  paymentIntentId,
  paymentMethodId,
  returnUrl,
  clientKey,
}) {
  const attributes = {
    payment_method: paymentMethodId,
  };
  if (clientKey) attributes.client_key = clientKey;
  if (returnUrl) attributes.return_url = returnUrl;

  const data = await paymongoRequest(`/payment_intents/${paymentIntentId}/attach`, {
    method: 'POST',
    body: JSON.stringify({ data: { attributes } }),
  });

  const nextAction = data.attributes?.next_action || {};
  return {
    paymentIntentId: data.id,
    status: data.attributes.status,
    redirectUrl: nextAction?.redirect?.url || null,
    qrImageUrl: nextAction?.code?.image_url || null,
  };
}

/**
 * Create a dynamic QR Ph checkout (Payment Intent → qrph method → attach).
 * Returns a Base64 QR image URL for display at the counter.
 */
async function createQrPhCheckout({ amountCentavos, metadata, description }) {
  const intent = await createPaymentIntent({
    amountCentavos,
    metadata,
    description: description || 'POS QR Ph payment',
    paymentMethodAllowed: ['qrph'],
  });

  const method = await createPaymentMethod({
    type: 'qrph',
    expirySeconds: 600,
  });
  const attached = await attachPaymentMethod({
    paymentIntentId: intent.paymentIntentId,
    paymentMethodId: method.paymentMethodId,
    clientKey: intent.clientKey,
  });

  if (!attached.qrImageUrl) {
    throw new Error('PayMongo did not return a QR code image');
  }

  return {
    paymentIntentId: intent.paymentIntentId,
    clientKey: intent.clientKey,
    status: attached.status,
    amount: intent.amount,
    qrImageUrl: attached.qrImageUrl,
  };
}

async function getPaymentIntent(paymentIntentId) {
  const data = await paymongoRequest(`/payment_intents/${paymentIntentId}`, {
    method: 'GET',
  });

  const nextAction = data.attributes?.next_action || {};
  return {
    paymentIntentId: data.id,
    status: data.attributes.status,
    metadata: data.attributes.metadata || {},
    amount: data.attributes.amount,
    qrImageUrl: nextAction?.code?.image_url || null,
  };
}

function pesosToCentavos(amount) {
  const value = Number(amount);
  if (!Number.isFinite(value) || value <= 0) {
    throw new Error('Invalid payment amount');
  }
  return Math.max(100, Math.round(value * 100));
}

module.exports = {
  createPaymentIntent,
  createPaymentMethod,
  attachPaymentMethod,
  createQrPhCheckout,
  getPaymentIntent,
  normalizePaymentMethodType,
  pesosToCentavos,
};
