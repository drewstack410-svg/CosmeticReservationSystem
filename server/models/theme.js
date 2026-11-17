/**
 * Theme model backed by Firestore
 * Collection: theme
 *
 * Document ID "palette" stores the app-wide color palette.
 */

const { getFirestore } = require('firebase-admin/firestore');
const { getFirebaseAdmin } = require('../config/firebaseAdmin');

const THEME_DOC_ID = 'palette';

function getThemeCollection() {
  getFirebaseAdmin();
  return getFirestore().collection('theme');
}

function mapThemeDoc(doc) {
  if (!doc || !doc.exists) return null;
  const data = doc.data() || {};
  return {
    id: doc.id,
    ...data,
  };
}

async function findDefault() {
  const doc = await getThemeCollection().doc(THEME_DOC_ID).get();
  return mapThemeDoc(doc);
}

async function saveDefault({ palette, updatedBy }) {
  const now = new Date();
  const docRef = getThemeCollection().doc(THEME_DOC_ID);
  const payload = {
    palette,
    updatedAt: now,
    updatedBy: updatedBy || null,
  };
  await docRef.set(payload, { merge: true });
  const doc = await docRef.get();
  return mapThemeDoc(doc);
}

async function removeDefault() {
  const docRef = getThemeCollection().doc(THEME_DOC_ID);
  const existing = await docRef.get();
  if (!existing.exists) return false;
  await docRef.delete();
  return true;
}

module.exports = {
  THEME_DOC_ID,
  findDefault,
  saveDefault,
  removeDefault,
};
