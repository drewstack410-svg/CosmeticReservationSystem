import { PAYMENTS_URL, apiRequest } from '../config/api';

/**
 * Customer cash booking (pay at clinic).
 * @param {object} payload
 */
export async function bookCashAppointment(payload) {
  const json = await apiRequest(`${PAYMENTS_URL}/appointment/cash`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return json.data;
}

/**
 * Staff POS walk-in / counter booking with cash payment.
 * @param {object} payload
 */
export async function createPosAppointment(payload) {
  const json = await apiRequest(`${PAYMENTS_URL}/appointment/pos`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return json.data;
}

/**
 * Staff POS — create a PayMongo QR Ph checkout (full amount).
 * @see https://docs.paymongo.com/docs/payment-acceptance-qr-ph-api
 */
export async function createPosQrCheckout(payload) {
  const json = await apiRequest(`${PAYMENTS_URL}/appointment/pos/qr`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return json.data;
}

/** Poll PayMongo QR Ph payment intent status (POS or mobile). */
export async function getPosQrStatus(paymentIntentId) {
  const json = await apiRequest(
    `${PAYMENTS_URL}/appointment/qr/${encodeURIComponent(paymentIntentId)}`,
    { method: 'GET' },
  );
  return json.data;
}

/** @deprecated Alias of getPosQrStatus */
export async function getQrPaymentStatus(paymentIntentId) {
  return getPosQrStatus(paymentIntentId);
}

export async function fetchPaymentsConfig() {
  const json = await apiRequest(`${PAYMENTS_URL}/config`, { method: 'GET' }, { skipAuth: true });
  return json.data ?? {
    publicKey: '',
    currency: 'PHP',
    paymentMethods: ['gcash', 'paymaya', 'qrph'],
  };
}

/**
 * Create a PayMongo Payment Intent for an appointment (GCash / Maya).
 * @see https://docs.paymongo.com/docs/payment-acceptance-introduction
 */
export async function createAppointmentPaymentIntent(payload) {
  const json = await apiRequest(`${PAYMENTS_URL}/appointment/intent`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return json.data;
}

/** Create a PayMongo Payment Intent for VIP membership fee. */
export async function createVipMembershipIntent(payload = {}) {
  const json = await apiRequest(`${PAYMENTS_URL}/vip/intent`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return json.data;
}

/** Finalize VIP membership after PayMongo payment succeeds. */
export async function finalizeVipMembershipPayment(payload) {
  const json = await apiRequest(`${PAYMENTS_URL}/vip/finalize`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return json.data;
}

/**
 * Attach GCash/Maya payment method and get wallet redirect URL.
 */
export async function payAppointment(payload) {
  const json = await apiRequest(`${PAYMENTS_URL}/appointment/pay`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return json.data;
}

/**
 * Finalize appointment after PayMongo redirects back (or after wallet success).
 */
export async function finalizeAppointmentPayment(payload) {
  const json = await apiRequest(`${PAYMENTS_URL}/appointment/finalize`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return json.data;
}
