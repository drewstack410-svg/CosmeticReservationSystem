/**
 * Firebase Auth user helpers (Admin SDK)
 */

const { getFirebaseAdmin } = require('../config/firebaseAdmin');

function mapAuthError(err) {
  const messages = {
    'auth/email-already-exists': 'User with this email already exists',
    'auth/invalid-email': 'Invalid email address',
    'auth/weak-password': 'Password must be at least 6 characters',
    'auth/user-not-found': 'User not found',
  };
  return messages[err.code] || err.message;
}

async function createAuthUser({ email, password, displayName, photoURL }) {
  const { auth } = getFirebaseAdmin();
  try {
    const record = await auth.createUser({
      email,
      password,
      displayName: displayName || undefined,
      photoURL: photoURL || undefined,
      emailVerified: false,
    });
    return record.uid;
  } catch (err) {
    throw new Error(mapAuthError(err));
  }
}

async function updateAuthUser(uid, data = {}) {
  if (!uid) return;

  const { auth } = getFirebaseAdmin();
  const payload = {};

  if (data.email !== undefined) payload.email = data.email;
  if (data.displayName !== undefined) payload.displayName = data.displayName;
  if (data.photoURL !== undefined && String(data.photoURL).trim()) {
    payload.photoURL = String(data.photoURL).trim();
  }

  if (!Object.keys(payload).length) return;

  try {
    await auth.updateUser(uid, payload);
  } catch (err) {
    throw new Error(mapAuthError(err));
  }
}

async function deleteAuthUser(uid) {
  if (!uid) return;

  const { auth } = getFirebaseAdmin();
  try {
    await auth.deleteUser(uid);
  } catch (err) {
    if (err.code !== 'auth/user-not-found') {
      throw new Error(mapAuthError(err));
    }
  }
}

async function setAuthUserDisabled(uid, disabled) {
  if (!uid) return;

  const { auth } = getFirebaseAdmin();
  try {
    await auth.updateUser(uid, { disabled: Boolean(disabled) });
  } catch (err) {
    if (err.code !== 'auth/user-not-found') {
      throw new Error(mapAuthError(err));
    }
  }
}

async function setEmailVerified(uid, emailVerified = true) {
  if (!uid) return;

  const { auth } = getFirebaseAdmin();
  try {
    await auth.updateUser(uid, { emailVerified: Boolean(emailVerified) });
  } catch (err) {
    if (err.code !== 'auth/user-not-found') {
      throw new Error(mapAuthError(err));
    }
  }
}

module.exports = {
  createAuthUser,
  updateAuthUser,
  deleteAuthUser,
  setAuthUserDisabled,
  setEmailVerified,
};
