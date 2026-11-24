/**
 * Role routes
 * Mounted at /api/roles
 */

const express = require('express');
const router = express.Router();
const roleController = require('../controllers/roleController');
const { requireAuth } = require('../middleware/authMiddleware');
const { requireAdmin } = require('../middleware/requireRole');

router.get('/', requireAuth, roleController.getAll);
router.get('/:id', requireAuth, roleController.getById);
router.post('/', requireAuth, requireAdmin, roleController.create);
router.put('/:id', requireAuth, requireAdmin, roleController.update);
router.delete('/:id', requireAuth, requireAdmin, roleController.remove);

module.exports = router;
