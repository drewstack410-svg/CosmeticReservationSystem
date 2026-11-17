const { getFirebaseAdmin } = require('../config/firebaseAdmin');

function attachDecodedUser(req, decoded) {
  req.firebaseUid = decoded.uid;
  req.firebaseEmail = decoded.email ? String(decoded.email).trim().toLowerCase() : null;
  req.user = decoded;
}

/**
 * Expects header: Authorization: Bearer <Firebase ID token>
 * Sets req.firebaseUid / req.firebaseEmail / req.user on success.
 */
async function verifyFirebaseToken(req, res, next) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !String(authHeader).startsWith('Bearer ')) {
    return res.status(401).json({ success: false, error: 'Authorization required' });
  }

  try {
    const { auth, getApps } = getFirebaseAdmin();
    if (!getApps().length) {
      return res.status(503).json({ success: false, error: 'Server authentication is not configured' });
    }
    const idToken = String(authHeader).slice(7).trim();
    const decoded = await auth.verifyIdToken(idToken);
    attachDecodedUser(req, decoded);
    return next();
  } catch (_) {
    return res.status(401).json({ success: false, error: 'Invalid or expired session' });
  }
}

/**
 * Attach Firebase user when Bearer token is present; otherwise continue anonymously.
 */
async function optionalFirebaseToken(req, res, next) {
  const authHeader = req.headers.authorization || req.headers.Authorization;
  if (!authHeader || typeof authHeader !== 'string' || !/^Bearer\s+/i.test(authHeader)) {
    return next();
  }

  try {
    const { auth, getApps } = getFirebaseAdmin();
    if (!getApps().length) {
      return next();
    }
    const idToken = String(authHeader).replace(/^Bearer\s+/i, '').trim();
    const decoded = await auth.verifyIdToken(idToken);
    attachDecodedUser(req, decoded);
  } catch (_) {
    // Treat bad/expired tokens as anonymous for status checks.
  }
  return next();
}

module.exports = { verifyFirebaseToken, optionalFirebaseToken };
