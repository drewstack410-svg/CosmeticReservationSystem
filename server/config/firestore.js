/**
 * Shared Firestore helpers for POSE data models.
 */

const { getFirestore } = require('firebase-admin/firestore');
const { getFirebaseAdmin } = require('./firebaseAdmin');

function db() {
  getFirebaseAdmin();
  return getFirestore();
}

module.exports = {
  db,
};
