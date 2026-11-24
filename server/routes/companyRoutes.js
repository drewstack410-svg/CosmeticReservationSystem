/**
 * Company routes — mounted at /api/company
 */

const express = require('express');
const router = express.Router();
const companyController = require('../controllers/companyController');
const { requireAuth } = require('../middleware/authMiddleware');
const { requireStaff } = require('../middleware/requireRole');

router.get('/', companyController.getCompany);
router.put('/', requireAuth, requireStaff, companyController.saveCompany);
router.delete('/', requireAuth, requireStaff, companyController.resetCompany);

module.exports = router;
