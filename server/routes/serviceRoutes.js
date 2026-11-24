/**
 * Service routes — mounted at /api/services
 */

const express = require('express');
const router = express.Router();
const serviceController = require('../controllers/serviceController');
const { requireAuth } = require('../middleware/authMiddleware');
const { requireStaff } = require('../middleware/requireRole');

router.get('/', serviceController.listPublic);
router.get('/manage', requireAuth, requireStaff, serviceController.listManage);
router.put('/promos/bulk', requireAuth, requireStaff, serviceController.bulkApplyPromo);
router.get('/:id', serviceController.getById);
router.post('/', requireAuth, requireStaff, serviceController.create);
router.post('/:id/archive', requireAuth, requireStaff, serviceController.archive);
router.post('/:id/unarchive', requireAuth, requireStaff, serviceController.unarchive);
router.put('/:id', requireAuth, requireStaff, serviceController.update);

module.exports = router;
