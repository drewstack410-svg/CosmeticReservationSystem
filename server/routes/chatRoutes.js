const express = require('express');
const { requireAuth } = require('../middleware/authMiddleware');
const chatController = require('../controllers/chatController');

const router = express.Router();

router.get('/', requireAuth, chatController.listThreads);
router.get('/me', requireAuth, chatController.getMyThread);
router.post('/', requireAuth, chatController.openThread);
router.get('/:id/messages', requireAuth, chatController.listMessages);
router.post('/:id/messages', requireAuth, chatController.sendMessage);
router.patch('/:id/read', requireAuth, chatController.markRead);
router.get('/:id', requireAuth, chatController.getThread);

module.exports = router;
