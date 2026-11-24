const CUSTOMER_ROLES = new Set(['', 'customer', 'patient', 'client']);

function normalizeRole(role) {
  return String(role || '').trim().toLowerCase();
}

function isCustomerRole(role) {
  return CUSTOMER_ROLES.has(normalizeRole(role));
}

function isAdminRole(role) {
  return normalizeRole(role) === 'admin';
}

function requireStaff(req, res, next) {
  if (!req.userId || !req.userProfile || isCustomerRole(req.userProfile.role)) {
    return res.status(403).json({
      success: false,
      error: 'Staff access required',
      code: 'forbidden',
    });
  }
  return next();
}

function requireAdmin(req, res, next) {
  if (!req.userProfile || !isAdminRole(req.userProfile.role)) {
    return res.status(403).json({
      success: false,
      error: 'Admin access required',
      code: 'forbidden',
    });
  }
  return next();
}

module.exports = {
  normalizeRole,
  isCustomerRole,
  isAdminRole,
  requireStaff,
  requireAdmin,
};
