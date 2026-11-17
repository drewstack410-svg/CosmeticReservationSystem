const crypto = require('crypto');
const { FieldValue, Timestamp, getFirestore } = require('firebase-admin/firestore');
const { getFirebaseAdmin } = require('../config/firebaseAdmin');

const OTP_LENGTH = 6;
const OTP_TTL_MS = 10 * 60 * 1000;
const RESEND_COOLDOWN_MS = 60 * 1000;
const MAX_VERIFY_ATTEMPTS = 5;

class OtpCooldownError extends Error {
  constructor(waitSeconds) {
    super(`Please wait ${waitSeconds} seconds before requesting another code.`);
    this.name = 'OtpCooldownError';
    this.code = 'otp_cooldown';
    this.status = 429;
    this.waitSeconds = waitSeconds;
  }
}

function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase();
}

function getOtpSecret() {
  const secret = process.env.PASSWORD_RESET_OTP_SECRET || process.env.FIREBASE_PRIVATE_KEY;
  if (!secret) {
    throw new Error('PASSWORD_RESET_OTP_SECRET is not configured.');
  }
  return secret;
}

function hashOtp(email, otp) {
  return crypto
    .createHash('sha256')
    .update(`${normalizeEmail(email)}:${otp}:${getOtpSecret()}`)
    .digest('hex');
}

function generateOtp() {
  const max = 10 ** OTP_LENGTH;
  const value = crypto.randomInt(0, max);
  return String(value).padStart(OTP_LENGTH, '0');
}

function createOtpStore(collectionName) {
  function getCollection() {
    getFirebaseAdmin();
    return getFirestore().collection(collectionName);
  }

  async function issueOtp(email) {
    const normalizedEmail = normalizeEmail(email);
    const docRef = getCollection().doc(normalizedEmail);
    const existing = await docRef.get();

    if (existing.exists) {
      const lastSentAt = existing.data()?.lastSentAt?.toMillis?.() || 0;
      const elapsed = Date.now() - lastSentAt;
      if (elapsed < RESEND_COOLDOWN_MS) {
        const waitSeconds = Math.ceil((RESEND_COOLDOWN_MS - elapsed) / 1000);
        throw new OtpCooldownError(waitSeconds);
      }
    }

    const otp = generateOtp();
    const expiresAt = Date.now() + OTP_TTL_MS;

    await docRef.set({
      otpHash: hashOtp(normalizedEmail, otp),
      expiresAt: Timestamp.fromMillis(expiresAt),
      attempts: 0,
      verified: false,
      lastSentAt: FieldValue.serverTimestamp(),
    });

    return { otp, expiresAt, expiresMinutes: OTP_TTL_MS / 60000 };
  }

  async function verifyOtp(email, otp, { markVerified = false, verifiedTtlMs } = {}) {
    const normalizedEmail = normalizeEmail(email);
    const code = String(otp || '').trim();

    if (!/^\d{6}$/.test(code)) {
      return false;
    }

    const docRef = getCollection().doc(normalizedEmail);
    const snapshot = await docRef.get();

    if (!snapshot.exists) {
      return false;
    }

    const data = snapshot.data() || {};
    const expiresAt = data.expiresAt?.toMillis?.() || 0;
    const attempts = Number(data.attempts) || 0;

    if (Date.now() > expiresAt) {
      await docRef.delete();
      return false;
    }

    if (attempts >= MAX_VERIFY_ATTEMPTS) {
      await docRef.delete();
      return false;
    }

    const isValid = data.otpHash === hashOtp(normalizedEmail, code);

    if (!isValid) {
      await docRef.update({ attempts: attempts + 1 });
      return false;
    }

    if (markVerified) {
      const payload = { verified: true };
      if (verifiedTtlMs) {
        payload.expiresAt = Timestamp.fromMillis(Date.now() + verifiedTtlMs);
      }
      await docRef.update(payload);
    }

    return true;
  }

  async function consumeVerified(email) {
    const normalizedEmail = normalizeEmail(email);
    const docRef = getCollection().doc(normalizedEmail);
    const snapshot = await docRef.get();

    if (!snapshot.exists) {
      return false;
    }

    const data = snapshot.data() || {};
    const expiresAt = data.expiresAt?.toMillis?.() || 0;

    if (Date.now() > expiresAt) {
      await docRef.delete();
      return false;
    }

    if (!data.verified) {
      return false;
    }

    await docRef.delete();
    return true;
  }

  async function deleteOtp(email) {
    const normalizedEmail = normalizeEmail(email);
    await getCollection().doc(normalizedEmail).delete();
  }

  return {
    issueOtp,
    verifyOtp,
    consumeVerified,
    deleteOtp,
  };
}

function httpStatusForOtpError(err, fallback = 500) {
  if (err?.status) return err.status;
  if (err?.code === 'otp_cooldown') return 429;
  return fallback;
}

module.exports = {
  OTP_LENGTH,
  OTP_TTL_MS,
  RESEND_COOLDOWN_MS,
  MAX_VERIFY_ATTEMPTS,
  OtpCooldownError,
  normalizeEmail,
  createOtpStore,
  httpStatusForOtpError,
};
