const express = require('express');
const downloadController = require('../controllers/downloadController');

const router = express.Router();

router.get('/', downloadController.listDownloads);
router.get('/android', downloadController.downloadAndroid);
router.get('/ios', downloadController.downloadIos);
router.get('/desktop', downloadController.downloadDesktop);

module.exports = router;
