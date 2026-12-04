/**
 * License routes — Model A email + webhook.
 * Mounted at /api/licenses
 * @see HOW_TO_INTEGRATE_LICENSE_OTHER_SYSTEMS.md
 */

const express = require('express');
const { verifyFirebaseToken, optionalFirebaseToken } = require('../middleware/verifyFirebaseToken');
const licenseController = require('../controllers/licenseController');

const router = express.Router();

router.get('/status', optionalFirebaseToken, licenseController.getStatus);
router.post('/refresh', verifyFirebaseToken, licenseController.refresh);
router.post('/deactivate', verifyFirebaseToken, licenseController.deactivate);
router.post('/release-session', verifyFirebaseToken, licenseController.releaseSession);
router.post('/takeover-session', verifyFirebaseToken, licenseController.takeOverSession);

module.exports = router;
module.exports.handleDrewStackWebhook = licenseController.handleDrewstackWebhook;
