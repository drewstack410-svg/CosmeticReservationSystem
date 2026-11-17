const { createOtpStore, normalizeEmail, OTP_TTL_MS } = require('./otpStore');
const { sendPasswordResetOtpEmail } = require('./emailService');

const store = createOtpStore('passwordResetOtps');

async function sendOtp(email) {
  const { otp, expiresAt, expiresMinutes } = await store.issueOtp(email);

  await sendPasswordResetOtpEmail({
    email: normalizeEmail(email),
    otp,
    expiresMinutes,
  });

  return { expiresAt };
}

module.exports = {
  sendOtp,
  verifyOtp: (email, otp) => store.verifyOtp(email, otp),
  deleteOtp: store.deleteOtp,
  normalizeEmail,
  OTP_TTL_MS,
};
