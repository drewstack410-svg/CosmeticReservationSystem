const userModel = require('../models/user');

/**
 * Use after `verifyFirebaseToken`. Sets `req.appUser` when role is staff or admin.
 * Patients / customers cannot mint license QR codes.
 */
async function requireStaffOrAdmin(req, res, next) {
  try {
    const uid = req.firebaseUid;
    if (!uid) {
      return res.status(401).json({ success: false, error: 'Unauthorized' });
    }
    let user = await userModel.findByUid(uid);
    if (!user && req.firebaseEmail) {
      user = await userModel.findByEmail(req.firebaseEmail);
    }
    if (!user) {
      return res.status(403).json({
        success: false,
        error:
          'No staff profile found for this login. Your Firebase account must match a Users entry (same email), or have uid set on your user record.',
        code: 'NO_PROFILE',
      });
    }
    const role = String(user.role || '').toLowerCase();
    if (role === 'customer' || role === 'patient' || role === 'client') {
      return res.status(403).json({
        success: false,
        error: 'Staff or admin access required. Customer accounts cannot open this page.',
        code: 'WRONG_ROLE',
        role,
      });
    }
    req.appUser = user;
    next();
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
}

module.exports = { requireStaffOrAdmin };
