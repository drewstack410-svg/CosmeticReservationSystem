const { getFirebaseAdmin } = require('../config/firebaseAdmin');
const userModel = require('../models/user');

function extractBearerToken(req) {
  const header = req.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return null;
  }
  return header.slice(7).trim();
}

/**
 * Verify Firebase ID token and attach auth context to the request.
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
async function requireAuth(req, res, next) {
  const token = extractBearerToken(req);
  if (!token) {
    return res.status(401).json({
      success: false,
      error: 'Authentication required',
      code: 'auth_required',
    });
  }

  try {
    const { auth } = getFirebaseAdmin();
    const decoded = await auth.verifyIdToken(token);
    const profile = await userModel.findByUid(decoded.uid);

    req.auth = decoded;
    req.userId = decoded.uid;
    req.userProfile = profile;
    return next();
  } catch (err) {
    const expired = err.code === 'auth/id-token-expired';
    return res.status(401).json({
      success: false,
      error: expired ? 'Session expired' : 'Invalid session',
      code: expired ? 'token_expired' : 'invalid_token',
    });
  }
}

/**
 * Attach auth when a valid token is present; continue without auth otherwise.
 */
async function optionalAuth(req, res, next) {
  const token = extractBearerToken(req);
  if (!token) {
    return next();
  }

  try {
    const { auth } = getFirebaseAdmin();
    const decoded = await auth.verifyIdToken(token);
    const profile = await userModel.findByUid(decoded.uid);

    req.auth = decoded;
    req.userId = decoded.uid;
    req.userProfile = profile;
  } catch {
    // Ignore invalid optional tokens.
  }

  return next();
}

/**
 * Allow self-registration (uid matches token) or admin-created users.
 */
function authorizeUserCreate(req, res, next) {
  const bodyUid = req.body?.uid ? String(req.body.uid) : null;
  const isSelfRegistration = bodyUid && bodyUid === req.userId;
  const isAdmin = req.userProfile?.role === 'admin';

  if (isSelfRegistration || isAdmin) {
    return next();
  }

  return res.status(403).json({
    success: false,
    error: 'Not authorized to create this user',
    code: 'forbidden',
  });
}

module.exports = {
  requireAuth,
  optionalAuth,
  authorizeUserCreate,
};
