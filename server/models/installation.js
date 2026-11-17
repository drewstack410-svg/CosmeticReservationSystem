/**
 * App installation state — Firestore: theme/settings.installation
 * Deployment-wide license code and session metadata (not per-device).
 */

const { getFirestore } = require('firebase-admin/firestore');
const { getFirebaseAdmin } = require('../config/firebaseAdmin');
const { SETTINGS_DOC_ID } = require('./settings');

function getThemeCollection() {
  getFirebaseAdmin();
  return getFirestore().collection('theme');
}

function sanitizeInstallation(input = {}) {
  const licenseCode = String(input.licenseCode || '').replace(/\D/g, '').slice(0, 16);

  const sessionLastActivity = Number(input.sessionLastActivity);
  const sessionExpiresAt = Number(input.sessionExpiresAt);

  return {
    licenseCode,
    sessionLastActivity: Number.isFinite(sessionLastActivity) ? sessionLastActivity : null,
    sessionExpiresAt: Number.isFinite(sessionExpiresAt) ? sessionExpiresAt : null,
    updatedAt: input.updatedAt || null,
  };
}

async function readInstallationDoc() {
  const doc = await getThemeCollection().doc(SETTINGS_DOC_ID).get();
  if (!doc.exists) return sanitizeInstallation();
  return sanitizeInstallation(doc.data()?.installation);
}

async function writeInstallation(installation, updatedBy = null) {
  const now = new Date();
  const payload = {
    ...installation,
    updatedAt: now,
  };

  await getThemeCollection().doc(SETTINGS_DOC_ID).set(
    {
      installation: payload,
      updatedAt: now,
      updatedBy: updatedBy || null,
    },
    { merge: true },
  );

  return payload;
}

async function getOrCreateInstallation() {
  const docRef = getThemeCollection().doc(SETTINGS_DOC_ID);
  const doc = await docRef.get();
  const installation = sanitizeInstallation(doc.exists ? doc.data()?.installation : {});

  if (!doc.exists) {
    return writeInstallation(installation);
  }

  return installation;
}

async function saveInstallation(patch = {}, updatedBy = null) {
  const current = await readInstallationDoc();
  const next = sanitizeInstallation({
    ...current,
    ...patch,
  });
  return writeInstallation(next, updatedBy);
}

module.exports = {
  sanitizeInstallation,
  getOrCreateInstallation,
  saveInstallation,
};
