const express = require('express');
const settingsController = require('../controllers/settingsController');
const { requireAuth } = require('../middleware/authMiddleware');
const { requireStaff, requireAdmin } = require('../middleware/requireRole');

const router = express.Router();

router.get('/public', settingsController.getPublicSettings);
router.get('/', requireAuth, requireStaff, settingsController.getSettings);
router.put('/', requireAuth, requireStaff, settingsController.saveSettings);
router.post('/smtp/test', requireAuth, requireAdmin, settingsController.sendTestEmail);

module.exports = router;
