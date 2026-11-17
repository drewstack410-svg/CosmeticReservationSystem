const express = require('express');
const settingsController = require('../controllers/settingsController');
const { requireAuth } = require('../middleware/authMiddleware');

const router = express.Router();

router.get('/public', settingsController.getPublicSettings);
router.get('/', requireAuth, settingsController.getSettings);
router.put('/', requireAuth, settingsController.saveSettings);
router.post('/smtp/test', requireAuth, settingsController.sendTestEmail);

module.exports = router;
