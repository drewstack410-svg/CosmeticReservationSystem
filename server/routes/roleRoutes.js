/**
 * Role routes
 * Mounted at /api/roles
 */

const express = require('express');
const router = express.Router();
const roleController = require('../controllers/roleController');
const { requireAuth } = require('../middleware/authMiddleware');

router.get('/', requireAuth, roleController.getAll);
router.get('/:id', requireAuth, roleController.getById);
router.post('/', requireAuth, roleController.create);
router.put('/:id', requireAuth, roleController.update);
router.delete('/:id', requireAuth, roleController.remove);

module.exports = router;
