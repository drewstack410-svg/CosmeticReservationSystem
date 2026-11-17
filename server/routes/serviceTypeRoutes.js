const express = require('express');
const router = express.Router();
const serviceTypeController = require('../controllers/serviceTypeController');
const { requireAuth } = require('../middleware/authMiddleware');

router.get('/', requireAuth, serviceTypeController.list);
router.post('/', requireAuth, serviceTypeController.create);
router.put('/:id', requireAuth, serviceTypeController.update);
router.delete('/:id', requireAuth, serviceTypeController.remove);

module.exports = router;
