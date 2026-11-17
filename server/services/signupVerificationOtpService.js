const { getFirebaseAdmin } = require('../config/firebaseAdmin');
const { createOtpStore, normalizeEmail, OTP_TTL_MS } = require('./otpStore');
const { sendSignupVerificationOtpEmail } = require('./emailService');
const userModel = require('../models/user');

const store = createOtpStore('signupVerificationOtps');

async function assertEmailAvailable(email) {
  const normalizedEmail = normalizeEmail(email);
  const existingProfile = await userModel.findByEmail(normalizedEmail);
  if (existingProfile) {
    const error = new Error('An account with this email already exists.');
    error.status = 409;
    error.code = 'email_taken';
    throw error;
  }

  const { auth } = getFirebaseAdmin();
  try {
    await auth.getUserByEmail(normalizedEmail);
    const error = new Error('An account with this email already exists.');
    error.status = 409;
    error.code = 'email_taken';
    throw error;
  } catch (err) {
    if (err.code === 'auth/user-not-found') {
      return;
    }
    throw err;
  }
}

async function sendOtp(email) {
  await assertEmailAvailable(email);
  const { otp, expiresAt, expiresMinutes } = await store.issueOtp(email);

  await sendSignupVerificationOtpEmail({
    email: normalizeEmail(email),
    otp,
    expiresMinutes,
  });

  return { expiresAt };
}

async function verifyOtp(email, otp) {
  return store.verifyOtp(email, otp, {
    markVerified: true,
    verifiedTtlMs: 2 * 60 * 60 * 1000,
  });
}

module.exports = {
  sendOtp,
  verifyOtp,
  consumeVerified: store.consumeVerified,
  deleteOtp: store.deleteOtp,
  normalizeEmail,
  OTP_TTL_MS,
};
