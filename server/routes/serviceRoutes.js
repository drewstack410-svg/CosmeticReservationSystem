/**
 * Service routes — mounted at /api/services
 */

const express = require('express');
const router = express.Router();
const serviceController = require('../controllers/serviceController');
const { requireAuth } = require('../middleware/authMiddleware');

router.get('/', serviceController.listPublic);
router.get('/manage', requireAuth, serviceController.listManage);
router.put('/promos/bulk', requireAuth, serviceController.bulkApplyPromo);
router.get('/:id', serviceController.getById);
router.post('/', requireAuth, serviceController.create);
router.post('/:id/archive', requireAuth, serviceController.archive);
router.post('/:id/unarchive', requireAuth, serviceController.unarchive);
router.put('/:id', requireAuth, serviceController.update);

module.exports = router;
