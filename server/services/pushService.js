const { getMessaging } = require('firebase-admin/messaging');
const { getFirebaseAdmin } = require('../config/firebaseAdmin');
const userModel = require('../models/user');

const INVALID_TOKEN_CODES = new Set([
  'messaging/invalid-registration-token',
  'messaging/registration-token-not-registered',
]);

function stringifyData(data = {}) {
  const payload = {};
  Object.entries(data || {}).forEach(([key, value]) => {
    if (value == null || value === '') return;
    payload[String(key)] = String(value);
  });
  return payload;
}

async function sendToTokens(tokens, { title, body, data } = {}) {
  const unique = [...new Set((tokens || []).map((token) => String(token || '').trim()).filter(Boolean))];
  if (unique.length === 0) return { sent: 0, failed: 0, invalid: [] };

  getFirebaseAdmin();
  const response = await getMessaging().sendEachForMulticast({
    tokens: unique,
    notification: {
      title: String(title || 'Cosmetic Reservation System').trim() || 'Cosmetic Reservation System',
      body: String(body || '').trim(),
    },
    data: stringifyData(data),
    android: {
      priority: 'high',
      notification: {
        channelId: 'pose_notifications',
        sound: 'default',
        priority: 'high',
        defaultSound: true,
        defaultVibrateTimings: true,
      },
    },
    apns: {
      headers: {
        'apns-priority': '10',
      },
      payload: {
        aps: {
          sound: 'default',
          badge: 1,
          contentAvailable: true,
        },
      },
    },
  });

  const invalid = [];
  response.responses.forEach((item, index) => {
    if (item.success) return;
    const code = item.error?.code || '';
    if (INVALID_TOKEN_CODES.has(code)) {
      invalid.push(unique[index]);
    } else {
      console.warn('FCM send failed:', code, item.error?.message);
    }
  });

  return {
    sent: response.successCount,
    failed: response.failureCount,
    invalid,
  };
}

/**
 * Push to one user's registered devices (mobile FCM), alongside in-app notifications.
 */
async function sendPushToUser(userId, { title, body, data } = {}) {
  const uid = String(userId || '').trim();
  if (!uid) return { sent: 0, failed: 0 };

  const tokens = await userModel.getFcmTokens(uid);
  if (tokens.length === 0) {
    console.warn(`FCM skipped for ${uid}: no device tokens registered`);
    return { sent: 0, failed: 0 };
  }

  const result = await sendToTokens(tokens, { title, body, data });
  if (result.invalid.length > 0) {
    await userModel.removeFcmTokens(uid, result.invalid);
  }

  if (result.sent > 0) {
    console.log(`FCM delivered ${result.sent} message(s) to user ${uid}`);
  }

  return { sent: result.sent, failed: result.failed };
}

module.exports = {
  sendPushToUser,
  sendToTokens,
};
