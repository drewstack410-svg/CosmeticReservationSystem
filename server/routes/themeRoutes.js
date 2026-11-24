/**
 * Theme routes
 * Mounted at /api/theme
 */

const express = require('express');
const router = express.Router();
const themeController = require('../controllers/themeController');
const { requireAuth } = require('../middleware/authMiddleware');
const { requireStaff } = require('../middleware/requireRole');

router.get('/', themeController.getTheme);
router.put('/', requireAuth, requireStaff, themeController.saveTheme);
router.delete('/', requireAuth, requireStaff, themeController.resetTheme);

module.exports = router;
