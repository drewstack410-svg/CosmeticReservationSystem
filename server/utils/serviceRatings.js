/**
 * Aggregate client ratings (stored on completed appointments) onto services by name.
 */

const { getFirestore } = require('firebase-admin/firestore');
const { getFirebaseAdmin } = require('../config/firebaseAdmin');

function appointmentsCollection() {
  getFirebaseAdmin();
  return getFirestore().collection('appointments');
}

function servicesCollection() {
  getFirebaseAdmin();
  return getFirestore().collection('services');
}

function parseServiceNames(serviceField) {
  return String(serviceField || '')
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean);
}

function normalizeName(name) {
  return String(name || '').trim().toLowerCase();
}

/**
 * @returns {Promise<Map<string, { sum: number, count: number }>>}
 */
async function loadRatingTotalsByServiceName() {
  const snapshot = await appointmentsCollection().get();
  const totals = new Map();

  snapshot.docs.forEach((doc) => {
    const data = doc.data() || {};
    const rating = Number(data.rating);
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) return;

    const serviceIds = Array.isArray(data.serviceIds)
      ? data.serviceIds.map((id) => String(id || '').trim()).filter(Boolean)
      : [];
    const keys = serviceIds.length > 0
      ? serviceIds.map((id) => `id:${id}`)
      : parseServiceNames(data.service).map((name) => `name:${normalizeName(name)}`).filter((key) => key !== 'name:');
    keys.forEach((key) => {
      const current = totals.get(key) || { sum: 0, count: 0 };
      current.sum += rating;
      current.count += 1;
      totals.set(key, current);
    });
  });

  return totals;
}

function statsForService(totals, service) {
  const byId = totals.get(`id:${String(service?.id || '').trim()}`);
  const byName = totals.get(`name:${normalizeName(service?.name)}`);
  const entry = byId?.count ? byId : byName;
  if (!entry || entry.count <= 0) {
    return { averageRating: 0, ratingCount: 0 };
  }
  return {
    averageRating: Math.round((entry.sum / entry.count) * 10) / 10,
    ratingCount: entry.count,
  };
}

/** Attach averageRating + ratingCount onto mapped service objects. */
async function attachServiceRatings(services) {
  const list = Array.isArray(services) ? services : [];
  if (list.length === 0) return list;

  const totals = await loadRatingTotalsByServiceName();
  return list.map((service) => ({
    ...service,
    ...statsForService(totals, service),
  }));
}

/**
 * Recompute and persist rating fields for the given service names
 * (or all services when names is empty).
 */
async function persistServiceRatings(serviceNames = []) {
  const totals = await loadRatingTotalsByServiceName();
  const snapshot = await servicesCollection().get();
  const wanted = new Set(
    (serviceNames || []).map(normalizeName).filter(Boolean),
  );

  const writes = [];
  snapshot.docs.forEach((doc) => {
    const data = doc.data() || {};
    const name = String(data.name || '').trim();
    if (!name) return;
    if (wanted.size > 0 && !wanted.has(normalizeName(name))) return;

    const stats = statsForService(totals, { id: doc.id, name });
    writes.push(
      doc.ref.set(
        {
          averageRating: stats.averageRating,
          ratingCount: stats.ratingCount,
          updatedAt: new Date(),
        },
        { merge: true },
      ),
    );
  });

  await Promise.all(writes);
  return totals;
}

module.exports = {
  parseServiceNames,
  attachServiceRatings,
  persistServiceRatings,
};
