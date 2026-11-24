const express = require('express');
const deviceController = require('../controllers/deviceController');
const { requireAuth } = require('../middleware/authMiddleware');
const { requireStaff } = require('../middleware/requireRole');

const router = express.Router();

router.post('/resolve', deviceController.resolveDevice);
router.get('/', requireAuth, requireStaff, deviceController.getDevices);

module.exports = router;
