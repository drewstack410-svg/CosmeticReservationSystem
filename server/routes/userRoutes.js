/**
 * User routes
 * Mounted at /api/users
 */

const express = require('express');
const router = express.Router();
const userController = require('../controllers/userController');
const { requireAuth, authorizeUserCreate } = require('../middleware/authMiddleware');
const { requireStaff } = require('../middleware/requireRole');

router.get('/landing-team', userController.getLandingTeam);
router.get('/doctors', userController.getDoctors);
router.get('/doctor-specialties', requireAuth, userController.getDoctorSpecialties);
router.get('/', requireAuth, requireStaff, userController.getAll);
router.post('/me/fcm-token', requireAuth, userController.registerFcmToken);
router.post('/me/fcm-token/remove', requireAuth, userController.unregisterFcmToken);
router.get('/:id', requireAuth, userController.getById);
router.post('/', requireAuth, authorizeUserCreate, userController.create);
router.put('/:id', requireAuth, userController.update);
router.post('/:id/archive', requireAuth, requireStaff, userController.archive);
router.post('/:id/unarchive', requireAuth, requireStaff, userController.unarchive);
router.delete('/:id', requireAuth, requireStaff, userController.remove);

module.exports = router;
