/**
 * Theme routes
 * Mounted at /api/theme
 */

const express = require('express');
const router = express.Router();
const themeController = require('../controllers/themeController');
const { requireAuth } = require('../middleware/authMiddleware');

router.get('/', themeController.getTheme);
router.put('/', requireAuth, themeController.saveTheme);
router.delete('/', requireAuth, themeController.resetTheme);

module.exports = router;
