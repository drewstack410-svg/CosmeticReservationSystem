const express = require('express');
const { requireAuth } = require('../middleware/authMiddleware');
const paymentController = require('../controllers/paymentController');

const router = express.Router();

router.get('/config', paymentController.getConfig);
router.post('/appointment/intent', requireAuth, paymentController.createAppointmentIntent);
router.post('/vip/intent', requireAuth, paymentController.createVipMembershipIntent);
router.post('/vip/finalize', requireAuth, paymentController.finalizeVipMembershipPayment);
router.post('/appointment/cash', requireAuth, paymentController.bookCashAppointment);
router.post('/appointment/pos', requireAuth, paymentController.bookPosAppointment);
router.post('/appointment/pos/qr', requireAuth, paymentController.createPosQrCheckout);
router.get('/appointment/pos/qr/:paymentIntentId', requireAuth, paymentController.getPosQrStatus);
router.get('/appointment/qr/:paymentIntentId', requireAuth, paymentController.getQrPaymentStatus);
router.post('/appointment/pay', requireAuth, paymentController.payAppointment);
router.post('/appointment/finalize', requireAuth, paymentController.finalizeAppointmentPayment);
router.get('/appointment/finalize', requireAuth, paymentController.finalizeAppointmentPayment);

module.exports = router;
