const crypto = require('crypto');

function getEventResource(payload) {
  if (!payload) return null;
  if (payload.type === 'event') return payload;
  if (payload.data?.type === 'event') return payload.data;
  return null;
}

function getEventType(payload) {
  const eventResource = getEventResource(payload);
  return String(
    eventResource?.attributes?.type
    || payload?.data?.attributes?.type
    || payload?.attributes?.type
    || '',
  ).trim();
}

/**
 * Pull payment_intent id from common PayMongo webhook shapes
 * (payment.paid, payment_intent.*, qr.*, nested attributes).
 */
function extractPaymentIntentId(payload) {
  if (!payload) return null;

  const eventResource = getEventResource(payload);
  const resource = eventResource?.attributes?.data
    || payload?.data?.attributes?.data
    || (payload?.data && payload.data.type !== 'event' ? payload.data : null)
    || payload;

  if (!resource || typeof resource !== 'object') return null;

  if (resource.type === 'payment_intent' && resource.id) {
    return resource.id;
  }
  if (typeof resource.id === 'string' && resource.id.startsWith('pi_')) {
    return resource.id;
  }

  const attrs = resource.attributes || {};
  if (attrs.payment_intent_id) {
    return attrs.payment_intent_id;
  }

  const nested = attrs.data;
  if (nested?.type === 'payment_intent' && nested.id) {
    return nested.id;
  }
  if (nested?.attributes?.payment_intent_id) {
    return nested.attributes.payment_intent_id;
  }
  if (typeof nested?.id === 'string' && nested.id.startsWith('pi_')) {
    return nested.id;
  }

  return null;
}

function verifyPaymongoSignature(rawBody, signatureHeader, secret) {
  if (!signatureHeader || !secret) {
    return false;
  }

  const parts = String(signatureHeader)
    .split(',')
    .map((part) => part.trim())
    .reduce((acc, part) => {
      const [key, value] = part.split('=');
      if (key && value) {
        acc[key] = value;
      }
      return acc;
    }, {});

  const timestamp = parts.t;
  const signature = parts.te || parts.li;
  if (!timestamp || !signature) {
    return false;
  }

  const ageSeconds = Math.abs((Date.now() / 1000) - Number(timestamp));
  if (!Number.isFinite(ageSeconds) || ageSeconds > 600) {
    return false;
  }

  const expected = crypto
    .createHmac('sha256', secret)
    .update(`${timestamp}.${rawBody}`)
    .digest('hex');
  const expectedBuffer = Buffer.from(expected, 'hex');
  const signatureBuffer = Buffer.from(signature, 'hex');

  if (
    expectedBuffer.length !== signatureBuffer.length
    || !crypto.timingSafeEqual(expectedBuffer, signatureBuffer)
  ) {
    return false;
  }

  return true;
}

module.exports = {
  getEventType,
  extractPaymentIntentId,
  verifyPaymongoSignature,
};
