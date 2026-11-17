/**
 * Company profile model — Firestore collection: theme
 * Document ID "profile" stores app-wide company / contact settings.
 */

const { getFirestore } = require('firebase-admin/firestore');
const { getFirebaseAdmin } = require('../config/firebaseAdmin');

const PROFILE_DOC_ID = 'profile';

function getThemeCollection() {
  getFirebaseAdmin();
  return getFirestore().collection('theme');
}

function mapProfileDoc(doc) {
  if (!doc || !doc.exists) return null;
  const data = doc.data() || {};
  return {
    id: doc.id,
    ...data,
  };
}

async function findDefault() {
  const doc = await getThemeCollection().doc(PROFILE_DOC_ID).get();
  return mapProfileDoc(doc);
}

async function saveDefault({ profile, updatedBy }) {
  const now = new Date();
  const docRef = getThemeCollection().doc(PROFILE_DOC_ID);
  const existing = await docRef.get();
  const previous = existing.exists ? (existing.data()?.profile || {}) : {};
  const previousLanding = previous.landing && typeof previous.landing === 'object'
    ? previous.landing
    : {};
  const nextLanding = profile.landing && typeof profile.landing === 'object'
    ? {
        ...previousLanding,
        ...profile.landing,
        servicesSection: {
          ...(previousLanding.servicesSection || {}),
          ...(profile.landing.servicesSection || {}),
        },
        aboutSection: {
          ...(previousLanding.aboutSection || {}),
          ...(profile.landing.aboutSection || {}),
        },
        teamSection: {
          ...(previousLanding.teamSection || {}),
          ...(profile.landing.teamSection || {}),
        },
        reviewsSection: {
          ...(previousLanding.reviewsSection || {}),
          ...(profile.landing.reviewsSection || {}),
        },
        ctaSection: {
          ...(previousLanding.ctaSection || {}),
          ...(profile.landing.ctaSection || {}),
        },
        contactSection: {
          ...(previousLanding.contactSection || {}),
          ...(profile.landing.contactSection || {}),
        },
      }
    : previousLanding;

  const mergedProfile = {
    ...previous,
    ...profile,
    ...(Object.keys(nextLanding).length ? { landing: nextLanding } : {}),
  };

  const payload = {
    profile: mergedProfile,
    updatedAt: now,
    updatedBy: updatedBy || null,
  };
  await docRef.set(payload, { merge: true });
  const doc = await docRef.get();
  return mapProfileDoc(doc);
}

async function removeDefault() {
  const docRef = getThemeCollection().doc(PROFILE_DOC_ID);
  const existing = await docRef.get();
  if (!existing.exists) return false;
  await docRef.delete();
  return true;
}

module.exports = {
  PROFILE_DOC_ID,
  findDefault,
  saveDefault,
  removeDefault,
};
