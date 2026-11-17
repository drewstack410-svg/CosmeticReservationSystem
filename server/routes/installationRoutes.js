const express = require('express');
const installationController = require('../controllers/installationController');

const router = express.Router();

router.get('/', installationController.getInstallation);
router.patch('/', installationController.patchInstallation);

module.exports = router;
