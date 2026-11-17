/**
 * Company routes — mounted at /api/company
 */

const express = require('express');
const router = express.Router();
const companyController = require('../controllers/companyController');
const { requireAuth } = require('../middleware/authMiddleware');

router.get('/', companyController.getCompany);
router.put('/', requireAuth, companyController.saveCompany);
router.delete('/', requireAuth, companyController.resetCompany);

module.exports = router;
