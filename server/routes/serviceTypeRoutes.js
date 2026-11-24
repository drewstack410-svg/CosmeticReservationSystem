const express = require('express');
const router = express.Router();
const serviceTypeController = require('../controllers/serviceTypeController');
const { requireAuth } = require('../middleware/authMiddleware');
const { requireStaff } = require('../middleware/requireRole');

router.get('/', requireAuth, serviceTypeController.list);
router.post('/', requireAuth, requireStaff, serviceTypeController.create);
router.put('/:id', requireAuth, requireStaff, serviceTypeController.update);
router.delete('/:id', requireAuth, requireStaff, serviceTypeController.remove);

module.exports = router;
