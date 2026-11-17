const express = require('express');
const cronController = require('../controllers/cronController');

const router = express.Router();

router.get('/appointment-reminders', cronController.appointmentReminders);
router.post('/appointment-reminders', cronController.appointmentReminders);

module.exports = router;
