/**
 * Session endpoints backed by Firebase ID tokens.
 */

const { getFirebaseAdmin } = require('../config/firebaseAdmin');
const { isEmailConfigured, SETTINGS_REQUIRED_MESSAGE } = require('../services/emailService');
const { httpStatusForOtpError } = require('../services/otpStore');
const passwordResetOtpService = require('../services/passwordResetOtpService');
const signupVerificationOtpService = require('../services/signupVerificationOtpService');
const authUserService = require('../services/authUserService');

function getSession(req, res) {
  const { auth, userProfile } = req;

  res.json({
    success: true,
    data: {
      uid: auth.uid,
      email: auth.email || userProfile?.email || '',
      role: userProfile?.role || null,
      expiresAt: auth.exp ? auth.exp * 1000 : null,
      issuedAt: auth.iat ? auth.iat * 1000 : null,
    },
  });
}

function otpFailure(res, err, fallbackMessage) {
  const status = err.message === SETTINGS_REQUIRED_MESSAGE
    ? 503
    : (err.status || httpStatusForOtpError(err));
  return res.status(status).json({
    success: false,
    error: err.message || fallbackMessage,
  });
}

async function requireSmtp(res) {
  if (await isEmailConfigured()) {
    return true;
  }

  res.status(503).json({
    success: false,
    error: SETTINGS_REQUIRED_MESSAGE,
  });
  return false;
}

function requireEmail(req, res) {
  const email = passwordResetOtpService.normalizeEmail(req.body?.email);
  if (!email) {
    res.status(400).json({ success: false, error: 'Email is required.' });
    return null;
  }
  return email;
}

async function sendForgotPasswordOtp(req, res) {
  try {
    if (!(await requireSmtp(res))) return;

    const email = requireEmail(req, res);
    if (!email) return;

    const { auth } = getFirebaseAdmin();

    try {
      await auth.getUserByEmail(email);
      await passwordResetOtpService.sendOtp(email);
    } catch (err) {
      if (err.code === 'auth/user-not-found') {
        return res.json({
          success: true,
          message: 'If an account exists for this email, a verification code has been sent.',
        });
      }
      throw err;
    }

    return res.json({
      success: true,
      message: 'If an account exists for this email, a verification code has been sent.',
    });
  } catch (err) {
    console.error('sendForgotPasswordOtp:', err.message);
    return otpFailure(res, err, 'Failed to send verification code.');
  }
}

async function resetPasswordWithOtp(req, res) {
  try {
    const email = passwordResetOtpService.normalizeEmail(req.body?.email);
    const otp = String(req.body?.otp || '').trim();
    const password = String(req.body?.password || '');

    if (!email) {
      return res.status(400).json({ success: false, error: 'Email is required.' });
    }

    if (!/^\d{6}$/.test(otp)) {
      return res.status(400).json({ success: false, error: 'Enter the 6-digit verification code.' });
    }

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        error: 'Password must be at least 6 characters.',
      });
    }

    const isValidOtp = await passwordResetOtpService.verifyOtp(email, otp);
    if (!isValidOtp) {
      return res.status(400).json({
        success: false,
        error: 'Invalid or expired verification code.',
      });
    }

    const { auth } = getFirebaseAdmin();
    const user = await auth.getUserByEmail(email);
    await auth.updateUser(user.uid, { password });
    await passwordResetOtpService.deleteOtp(email);

    return res.json({
      success: true,
      message: 'Password updated successfully. You can sign in now.',
    });
  } catch (err) {
    console.error('resetPasswordWithOtp:', err.message);

    if (err.code === 'auth/weak-password') {
      return res.status(400).json({
        success: false,
        error: 'Password must be at least 6 characters.',
      });
    }

    return res.status(500).json({
      success: false,
      error: 'Failed to reset password.',
    });
  }
}

async function sendSignupVerificationOtp(req, res) {
  try {
    if (!(await requireSmtp(res))) return;

    const email = requireEmail(req, res);
    if (!email) return;

    await signupVerificationOtpService.sendOtp(email);

    return res.json({
      success: true,
      message: 'Verification code sent. Check your email.',
    });
  } catch (err) {
    console.error('sendSignupVerificationOtp:', err.message);
    return otpFailure(res, err, 'Failed to send verification code.');
  }
}

async function verifySignupOtp(req, res) {
  try {
    const email = signupVerificationOtpService.normalizeEmail(req.body?.email);
    const otp = String(req.body?.otp || '').trim();

    if (!email) {
      return res.status(400).json({ success: false, error: 'Email is required.' });
    }

    if (!/^\d{6}$/.test(otp)) {
      return res.status(400).json({ success: false, error: 'Enter the 6-digit verification code.' });
    }

    const isValidOtp = await signupVerificationOtpService.verifyOtp(email, otp);
    if (!isValidOtp) {
      return res.status(400).json({
        success: false,
        error: 'Invalid or expired verification code.',
      });
    }

    return res.json({
      success: true,
      message: 'Email verified. You can continue creating your account.',
    });
  } catch (err) {
    console.error('verifySignupOtp:', err.message);
    return otpFailure(res, err, 'Failed to verify code.');
  }
}

async function completeSignupVerification(req, res) {
  try {
    const email = signupVerificationOtpService.normalizeEmail(
      req.auth?.email || req.body?.email,
    );

    if (!email) {
      return res.status(400).json({ success: false, error: 'Email is required.' });
    }

    const consumed = await signupVerificationOtpService.consumeVerified(email);
    if (!consumed) {
      return res.status(400).json({
        success: false,
        error: 'Verify your email with the code we sent before creating an account.',
      });
    }

    await authUserService.setEmailVerified(req.userId, true);

    return res.json({
      success: true,
      message: 'Email verified.',
    });
  } catch (err) {
    console.error('completeSignupVerification:', err.message);
    return otpFailure(res, err, 'Failed to complete email verification.');
  }
}

module.exports = {
  getSession,
  sendForgotPasswordOtp,
  resetPasswordWithOtp,
  sendSignupVerificationOtp,
  verifySignupOtp,
  completeSignupVerification,
};
