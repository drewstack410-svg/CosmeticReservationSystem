/**
 * Clinic service model — Firestore collection: services
 * Used by the mobile app for booking and the admin dashboard for management.
 */

const { getFirestore } = require('firebase-admin/firestore');
const { getFirebaseAdmin } = require('../config/firebaseAdmin');

function getServicesCollection() {
  getFirebaseAdmin();
  return getFirestore().collection('services');
}

/** Reservation fee paid on mobile booking — capped by the price the client pays. */
function normalizeReservationFee(data = {}, serviceAmount = 0) {
  let fee = Number(data.reservationFee);
  if (!Number.isFinite(fee) || fee < 0) fee = 0;
  if (serviceAmount > 0 && fee > serviceAmount) fee = serviceAmount;
  return { reservationFee: fee };
}

/** Optional promo label and price. Empty means the service has no promo. */
function normalizePromo(data = {}, serviceAmount = 0) {
  const promoType = String(data.promoType || '').trim().slice(0, 80);
  const raw = data.promoPrice;
  if (raw === '' || raw == null) {
    return { promoType, promoPrice: null };
  }
  let promoPrice = Number(raw);
  if (!Number.isFinite(promoPrice) || promoPrice < 0) {
    return { promoType, promoPrice: null };
  }
  if (serviceAmount > 0 && promoPrice > serviceAmount) promoPrice = serviceAmount;
  return { promoType, promoPrice };
}

function mapServiceDoc(doc) {
  if (!doc || !doc.exists) return null;
  const data = doc.data() || {};
  const amount = Number(data.amount) || 0;
  const promo = normalizePromo(data, amount);
  const payable = promo.promoPrice != null ? promo.promoPrice : amount;
  const reservation = normalizeReservationFee(data, payable);
  const ratingCount = Number(data.ratingCount);
  const averageRating = Number(data.averageRating);
  return {
    id: doc.id,
    name: data.name || '',
    description: data.description || '',
    amount,
    active: data.active !== false,
    archived: data.archived === true,
    archivedAt: data.archivedAt || null,
    imageUrl: String(data.imageUrl || '').trim(),
    specialty: String(data.specialty || '').trim(),
    assignedDoctorId: String(data.assignedDoctorId || '').trim(),
    assignedDoctorName: String(data.assignedDoctorName || '').trim(),
    averageRating: Number.isFinite(averageRating) && averageRating > 0
      ? Math.round(averageRating * 10) / 10
      : 0,
    ratingCount: Number.isInteger(ratingCount) && ratingCount > 0 ? ratingCount : 0,
    ...promo,
    ...reservation,
    createdAt: data.createdAt || null,
    updatedAt: data.updatedAt || null,
  };
}

function normalizeAssignedDoctor(data = {}) {
  const assignedDoctorId = String(data.assignedDoctorId || '').trim();
  const assignedDoctorName = String(data.assignedDoctorName || '').trim();
  if (!assignedDoctorId && !assignedDoctorName) {
    return { assignedDoctorId: '', assignedDoctorName: '' };
  }
  return { assignedDoctorId, assignedDoctorName };
}

function normalizeServiceInput(data = {}) {
  const name = String(data.name || '').trim();
  const description = String(data.description || '').trim();
  const amount = Number(data.amount);
  const normalizedAmount = Number.isFinite(amount) && amount >= 0 ? amount : 0;
  const promo = normalizePromo(data, normalizedAmount);
  const payable = promo.promoPrice != null ? promo.promoPrice : normalizedAmount;
  const reservation = normalizeReservationFee(data, payable);
  const assigned = normalizeAssignedDoctor(data);

  return {
    name,
    description,
    amount: normalizedAmount,
    active: data.active !== false,
    imageUrl: String(data.imageUrl || '').trim(),
    specialty: String(data.specialty || '').trim(),
    ...assigned,
    ...promo,
    ...reservation,
  };
}

function sortServices(services) {
  return [...services].sort((a, b) => a.name.localeCompare(b.name));
}

async function findAll({ activeOnly = false, includeArchived = false } = {}) {
  const snapshot = await getServicesCollection().get();
  let services = snapshot.docs.map(mapServiceDoc).filter(Boolean);

  if (!includeArchived) {
    services = services.filter((service) => !service.archived);
  }

  if (activeOnly) {
    services = services.filter((service) => service.active && !service.archived);
  }

  return sortServices(services);
}

async function findById(id) {
  if (!id) return null;
  const doc = await getServicesCollection().doc(String(id)).get();
  return mapServiceDoc(doc);
}

async function add(data) {
  const payload = normalizeServiceInput(data);
  if (!payload.name) {
    throw new Error('Service name is required');
  }

  const now = new Date();
  const docRef = await getServicesCollection().add({
    ...payload,
    createdAt: now,
    updatedAt: now,
  });

  const doc = await docRef.get();
  return mapServiceDoc(doc);
}

async function update(id, data) {
  if (!id) return null;

  const docRef = getServicesCollection().doc(String(id));
  const existing = await docRef.get();
  if (!existing.exists) return null;

  const payload = normalizeServiceInput({ ...existing.data(), ...data });
  if (!payload.name) {
    throw new Error('Service name is required');
  }

  payload.updatedAt = new Date();
  await docRef.update(payload);

  const updated = await docRef.get();
  return mapServiceDoc(updated);
}

async function archive(id) {
  if (!id) return null;
  const docRef = getServicesCollection().doc(String(id));
  const existing = await docRef.get();
  if (!existing.exists) return null;

  await docRef.update({
    archived: true,
    archivedAt: new Date(),
    active: false,
    updatedAt: new Date(),
  });

  const updated = await docRef.get();
  return mapServiceDoc(updated);
}

async function unarchive(id) {
  if (!id) return null;
  const docRef = getServicesCollection().doc(String(id));
  const existing = await docRef.get();
  if (!existing.exists) return null;

  await docRef.update({
    archived: false,
    archivedAt: null,
    active: true,
    updatedAt: new Date(),
  });

  const updated = await docRef.get();
  return mapServiceDoc(updated);
}

module.exports = {
  findAll,
  findById,
  add,
  update,
  archive,
  unarchive,
};
