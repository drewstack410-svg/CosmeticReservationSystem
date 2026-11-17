const express = require('express');
const deviceController = require('../controllers/deviceController');

const router = express.Router();

router.post('/resolve', deviceController.resolveDevice);
router.get('/', deviceController.getDevices);

module.exports = router;
