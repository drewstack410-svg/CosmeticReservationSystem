/**
 * Service type model — Firestore collection: serviceTypes
 * Used as the "Service type" options for clinic services.
 */

const { getFirestore } = require('firebase-admin/firestore');
const { getFirebaseAdmin } = require('../config/firebaseAdmin');

function getCollection() {
  getFirebaseAdmin();
  return getFirestore().collection('serviceTypes');
}

function mapDoc(doc) {
  if (!doc || !doc.exists) return null;
  const data = doc.data() || {};
  return {
    id: doc.id,
    name: String(data.name || '').trim(),
    createdAt: data.createdAt || null,
    updatedAt: data.updatedAt || null,
  };
}

function sortTypes(list) {
  return [...list].sort((a, b) => a.name.localeCompare(b.name));
}

async function findAll() {
  const snapshot = await getCollection().get();
  return sortTypes(snapshot.docs.map(mapDoc).filter(Boolean));
}

async function findById(id) {
  if (!id) return null;
  const doc = await getCollection().doc(String(id)).get();
  return mapDoc(doc);
}

async function add(data) {
  const name = String(data?.name || '').trim();
  if (!name) throw new Error('Service type name is required');
  if (name.length > 80) throw new Error('Service type name must be less than 80 characters');

  const existing = await findAll();
  if (existing.some((item) => item.name.toLowerCase() === name.toLowerCase())) {
    throw new Error('A service type with that name already exists');
  }

  const now = new Date();
  const docRef = await getCollection().add({
    name,
    createdAt: now,
    updatedAt: now,
  });
  return mapDoc(await docRef.get());
}

async function update(id, data) {
  if (!id) return null;
  const docRef = getCollection().doc(String(id));
  const existing = await docRef.get();
  if (!existing.exists) return null;

  const name = String(data?.name || '').trim();
  if (!name) throw new Error('Service type name is required');
  if (name.length > 80) throw new Error('Service type name must be less than 80 characters');

  const others = await findAll();
  if (others.some((item) => item.id !== String(id) && item.name.toLowerCase() === name.toLowerCase())) {
    throw new Error('A service type with that name already exists');
  }

  await docRef.update({ name, updatedAt: new Date() });
  const serviceModel = require('./service');
  await serviceModel.renameForType(String(id), name);
  return mapDoc(await docRef.get());
}

async function remove(id) {
  if (!id) return false;
  const docRef = getCollection().doc(String(id));
  const existing = await docRef.get();
  if (!existing.exists) return false;
  await docRef.delete();
  return true;
}

module.exports = {
  findAll,
  findById,
  add,
  update,
  remove,
};
