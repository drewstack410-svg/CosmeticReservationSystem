/**
 * App settings — Firestore collection: theme, document: settings
 */

const { getFirestore } = require('firebase-admin/firestore');
const { getFirebaseAdmin } = require('../config/firebaseAdmin');

const SETTINGS_DOC_ID = 'settings';

function getThemeCollection() {
  getFirebaseAdmin();
  return getFirestore().collection('theme');
}

function mapSettingsDoc(doc) {
  if (!doc || !doc.exists) return null;
  const data = doc.data() || {};
  return {
    id: doc.id,
    ...data,
  };
}

async function findDefault() {
  const doc = await getThemeCollection().doc(SETTINGS_DOC_ID).get();
  return mapSettingsDoc(doc);
}

async function getSmtpSettings() {
  const settings = await findDefault();
  return settings?.smtp || null;
}

async function saveSmtp({ smtp, updatedBy }) {
  const now = new Date();
  const docRef = getThemeCollection().doc(SETTINGS_DOC_ID);
  const payload = {
    smtp,
    updatedAt: now,
    updatedBy: updatedBy || null,
  };
  await docRef.set(payload, { merge: true });
  const doc = await docRef.get();
  return mapSettingsDoc(doc);
}

async function saveTermsAndConditions({ termsAndConditions, updatedBy }) {
  const now = new Date();
  const docRef = getThemeCollection().doc(SETTINGS_DOC_ID);
  const payload = {
    termsAndConditions,
    updatedAt: now,
    updatedBy: updatedBy || null,
  };
  await docRef.set(payload, { merge: true });
  const doc = await docRef.get();
  return mapSettingsDoc(doc);
}

async function saveLegalContent({ legalContent, updatedBy }) {
  const now = new Date();
  const docRef = getThemeCollection().doc(SETTINGS_DOC_ID);
  const payload = {
    legalContent: {
      ...legalContent,
      updatedAt: now,
    },
    updatedAt: now,
    updatedBy: updatedBy || null,
  };
  await docRef.set(payload, { merge: true });
  const doc = await docRef.get();
  return mapSettingsDoc(doc);
}

module.exports = {
  SETTINGS_DOC_ID,
  findDefault,
  getSmtpSettings,
  saveSmtp,
  saveTermsAndConditions,
  saveLegalContent,
};
