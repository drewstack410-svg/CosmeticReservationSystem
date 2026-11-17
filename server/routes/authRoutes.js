const express = require('express');
const authController = require('../controllers/authController');
const { requireAuth } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/session', requireAuth, authController.getSession);
router.post('/forgot-password/send-otp', authController.sendForgotPasswordOtp);
router.post('/forgot-password/reset', authController.resetPasswordWithOtp);
router.post('/signup/send-otp', authController.sendSignupVerificationOtp);
router.post('/signup/verify-otp', authController.verifySignupOtp);
router.post(
  '/signup/complete-verification',
  requireAuth,
  authController.completeSignupVerification,
);

module.exports = router;
