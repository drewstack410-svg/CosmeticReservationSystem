const express = require('express');
const { requireAuth } = require('../middleware/authMiddleware');
const appointmentController = require('../controllers/appointmentController');

const router = express.Router();

router.get('/', requireAuth, appointmentController.listAppointments);
router.get('/reviews', appointmentController.listPublicReviews);
router.get('/booked-slots', requireAuth, appointmentController.getBookedSlots);
router.get('/:id', requireAuth, appointmentController.getAppointment);
router.post('/:id/review', requireAuth, appointmentController.submitReview);
router.patch('/:id', requireAuth, appointmentController.updateAppointment);

module.exports = router;
