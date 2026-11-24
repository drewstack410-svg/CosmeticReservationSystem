const express = require('express');
const authController = require('../controllers/authController');
const { requireAuth } = require('../middleware/authMiddleware');
const { authLimiter } = require('../middleware/rateLimit');

const router = express.Router();

router.get('/session', requireAuth, authController.getSession);
router.post('/forgot-password/send-otp', authLimiter, authController.sendForgotPasswordOtp);
router.post('/forgot-password/reset', authLimiter, authController.resetPasswordWithOtp);
router.post('/signup/send-otp', authLimiter, authController.sendSignupVerificationOtp);
router.post('/signup/verify-otp', authLimiter, authController.verifySignupOtp);
router.post(
  '/signup/complete-verification',
  requireAuth,
  authController.completeSignupVerification,
);

module.exports = router;
