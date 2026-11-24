/**
 * User model backed by Firestore
 * Collection: users
 *
 * Each document uses the Firebase Auth UID as the document ID.
 */

const { FieldValue, getFirestore } = require('firebase-admin/firestore');
const { getFirebaseAdmin } = require('../config/firebaseAdmin');
const { normalizeAvailability } = require('../utils/doctorAvailability');

function getUsersCollection() {
  getFirebaseAdmin();
  return getFirestore().collection('users');
}

/**
 * Normalize Firestore document into plain object
 * @param {import('firebase-admin/firestore').QueryDocumentSnapshot|import('firebase-admin/firestore').DocumentSnapshot} doc
 */
function primaryAddress(addresses) {
  if (!Array.isArray(addresses) || addresses.length === 0) return null;
  return addresses.find((address) => address.isDefault) || addresses[0];
}

function projectContact(addresses) {
  const primary = primaryAddress(addresses);
  if (!primary) return { phoneNumber: '', address: '' };
  const address = primary.formattedAddress
    || [primary.houseNo, primary.streetName, primary.building].filter(Boolean).join(', ');
  return {
    phoneNumber: primary.phone || '',
    address,
  };
}

function mapUserDoc(doc) {
  if (!doc || !doc.exists) return null;
  const data = doc.data() || {};
  const addresses = normalizeAddresses(data.addresses);
  const contact = addresses.length ? projectContact(addresses) : {
    phoneNumber: String(data.phoneNumber || '').trim(),
    address: String(data.address || '').trim(),
  };
  const user = {
    id: doc.id,
    ...data,
    uid: doc.id,
    addresses,
    specialties: normalizeSpecialties(data),
    phoneNumber: contact.phoneNumber,
    address: contact.address,
  };
  const derivedName = formatUserName(user);
  if (derivedName) user.displayName = derivedName;
  delete user.specialty;
  return user;
}

function formatUserName(data) {
  const parts = [data.firstName, data.middleName, data.lastName].filter(Boolean);
  const fullName = parts.join(' ').trim();
  return fullName || data.displayName || '';
}

function normalizeHealthAttachments(attachments) {
  if (!Array.isArray(attachments)) return [];

  return attachments
    .map((item, index) => ({
      id: String(item?.id || `attachment-${index + 1}`).trim(),
      name: String(item?.name || '').trim(),
      url: String(item?.url || '').trim(),
    }))
    .filter((item) => item.name && item.url);
}

function normalizeSpecialties(data) {
  const source = data?.specialties ?? data?.specialty;
  if (Array.isArray(source)) {
    const seen = new Set();
    const result = [];
    source.forEach((item) => {
      const value = String(item || '').trim();
      if (!value) return;
      const key = value.toLowerCase();
      if (seen.add(key)) {
        result.push(value);
      }
    });
    result.sort((a, b) => a.localeCompare(b));
    return result;
  }

  const legacy = String(source || '').trim();
  return legacy ? [legacy] : [];
}

function formatSpecialtiesLabel(specialties) {
  if (Array.isArray(specialties)) {
    return specialties.join(', ');
  }
  return normalizeSpecialties(specialties).join(', ');
}

function normalizeAddresses(addresses) {
  if (!Array.isArray(addresses)) return [];

  return addresses
    .map((address) => ({
      id: String(address?.id || '').trim(),
      contactFullName: String(address?.contactFullName || '').trim(),
      phone: String(address?.phone || '').trim(),
      streetName: String(address?.streetName || address?.line1 || '').trim(),
      building: String(address?.building || '').trim(),
      houseNo: String(address?.houseNo || '').trim(),
      latitude: address?.latitude != null ? Number(address.latitude) : null,
      longitude: address?.longitude != null ? Number(address.longitude) : null,
      formattedAddress: String(address?.formattedAddress || '').trim(),
      isDefault: Boolean(address?.isDefault),
    }))
    .filter((address) => address.contactFullName && address.phone && address.streetName);
}

/**
 * Find all users
 * @returns {Promise<Object[]>}
 */
async function findAll() {
  const snapshot = await getUsersCollection().get();
  return snapshot.docs.map(mapUserDoc).filter(Boolean);
}

/**
 * Find user by Firestore document ID (UID)
 * @param {string} id
 * @returns {Promise<Object|null>}
 */
async function findById(id) {
  if (!id) return null;
  const doc = await getUsersCollection().doc(String(id)).get();
  return mapUserDoc(doc);
}

/**
 * Find user by email
 * @param {string} email
 * @returns {Promise<Object|null>}
 */
async function findByEmail(email) {
  if (!email) return null;
  const snapshot = await getUsersCollection().where('email', '==', email).limit(1).get();
  if (snapshot.empty) return null;
  return mapUserDoc(snapshot.docs[0]);
}

/**
 * Find user by Firebase UID (same as ID)
 * @param {string} uid
 * @returns {Promise<Object|null>}
 */
async function findByUid(uid) {
  return findById(uid);
}

async function findByIds(ids) {
  const unique = [...new Set((ids || []).map((id) => String(id || '').trim()).filter(Boolean))];
  const byId = new Map();
  if (unique.length === 0) return byId;

  const snaps = await getFirestore().getAll(
    ...unique.map((id) => getUsersCollection().doc(id)),
  );
  snaps.forEach((snap) => {
    const user = mapUserDoc(snap);
    if (user) byId.set(user.id, user);
  });
  return byId;
}

/**
 * Add a user
 * If uid is provided, it is used as the document ID; otherwise an auto ID is created.
 * @param {Object} data
 * @returns {Promise<Object>}
 */
async function add(data) {
  const now = new Date();
  const addresses = normalizeAddresses(data.addresses);
  const contact = addresses.length ? projectContact(addresses) : {
    phoneNumber: String(data.phoneNumber || '').trim(),
    address: String(data.address || '').trim(),
  };
  const payload = {
    email: data.email || '',
    displayName: formatUserName(data) || data.displayName || '',
    firstName: data.firstName || '',
    middleName: data.middleName || '',
    lastName: data.lastName || '',
    gender: data.gender || '',
    birthDate: data.birthDate || '',
    role: data.role || 'customer',
    specialties: normalizeSpecialties(data),
    photoURL: data.photoURL || '',
    showOnLandingPage: Boolean(data.showOnLandingPage),
    landingDescription: data.landingDescription || '',
    addresses,
    phoneNumber: contact.phoneNumber,
    address: contact.address,
    allergies: String(data.allergies || '').trim(),
    medications: String(data.medications || '').trim(),
    medicalHistory: String(data.medicalHistory || '').trim(),
    healthAttachments: normalizeHealthAttachments(data.healthAttachments),
    availability: normalizeAvailability(data.availability),
    isVip: data.isVip === true,
    createdAt: data.createdAt || now,
    updatedAt: now,
  };

  const usersCollection = getUsersCollection();
  let docRef;
  const documentId = data.uid || null;
  if (documentId) {
    docRef = usersCollection.doc(String(documentId));
    await docRef.set(payload, { merge: true });
  } else {
    docRef = await usersCollection.add(payload);
  }

  const doc = await docRef.get();
  return mapUserDoc(doc);
}

/**
 * Update a user
 * @param {string} id
 * @param {Object} data
 * @returns {Promise<Object|null>}
 */
async function update(id, data) {
  if (!id) return null;
  const docRef = getUsersCollection().doc(String(id));
  const existing = await docRef.get();
  if (!existing.exists) return null;

  const allowed = [
    'email',
    'displayName',
    'firstName',
    'middleName',
    'lastName',
    'gender',
    'birthDate',
    'role',
    'specialties',
    'uid',
    'photoURL',
    'showOnLandingPage',
    'landingDescription',
    'addresses',
    'allergies',
    'medications',
    'medicalHistory',
    'healthAttachments',
    'healthQuestionnaire',
    'clientRemarks',
    'doctorRemarks',
    'address',
    'phoneNumber',
    'availability',
    'isVip',
    'archived',
    'archivedAt',
  ];
  const updateData = {};
  allowed.forEach((key) => {
    if (data[key] !== undefined) {
      if (key === 'addresses') {
        updateData[key] = normalizeAddresses(data[key]);
      } else if (key === 'healthAttachments') {
        updateData[key] = normalizeHealthAttachments(data[key]);
      } else if (key === 'healthQuestionnaire') {
        updateData[key] = data[key];
      } else if (key === 'specialties') {
        updateData[key] = normalizeSpecialties(data);
      } else if (key === 'availability') {
        updateData[key] = normalizeAvailability(data[key]);
      } else if (key === 'isVip') {
        updateData[key] = data[key] === true;
      } else if (key === 'clientRemarks' || key === 'doctorRemarks') {
        updateData[key] = String(data[key] ?? '').trim();
      } else if (key === 'address' || key === 'phoneNumber') {
        updateData[key] = String(data[key] ?? '').trim();
      } else {
        updateData[key] = data[key];
      }
    }
  });
  if (data.addresses === undefined && (data.phoneNumber !== undefined || data.address !== undefined)) {
    const existingAddresses = normalizeAddresses(existing.data()?.addresses);
    if (existingAddresses.length > 0) {
      const index = existingAddresses.findIndex((address) => address.isDefault);
      const target = index >= 0 ? index : 0;
      const nextAddress = { ...existingAddresses[target] };
      if (data.phoneNumber !== undefined) nextAddress.phone = String(data.phoneNumber).trim();
      if (data.address !== undefined) nextAddress.formattedAddress = String(data.address).trim();
      existingAddresses[target] = nextAddress;
      updateData.addresses = normalizeAddresses(existingAddresses);
    }
  }
  if (updateData.addresses) {
    const contact = projectContact(updateData.addresses);
    updateData.phoneNumber = contact.phoneNumber;
    updateData.address = contact.address;
  }
  const derivedName = formatUserName({ ...existing.data(), ...updateData });
  if (derivedName) updateData.displayName = derivedName;
  updateData.uid = FieldValue.delete();
  updateData.specialty = FieldValue.delete();
  updateData.updatedAt = new Date();

  await docRef.update(updateData);
  const updated = await docRef.get();
  return mapUserDoc(updated);
}

/**
 * Remove a user
 * @param {string} id
 * @returns {Promise<boolean>}
 */
async function remove(id) {
  if (!id) return false;
  const docRef = getUsersCollection().doc(String(id));
  const existing = await docRef.get();
  if (!existing.exists) return false;
  await docRef.delete();
  return true;
}

/**
 * Soft-archive a user (keeps the Firestore/Auth records).
 * @param {string} id
 * @returns {Promise<Object|null>}
 */
async function archive(id) {
  if (!id) return null;
  return update(id, {
    archived: true,
    archivedAt: new Date(),
    showOnLandingPage: false,
  });
}

/**
 * Restore an archived user.
 * @param {string} id
 * @returns {Promise<Object|null>}
 */
async function unarchive(id) {
  if (!id) return null;
  return update(id, {
    archived: false,
    archivedAt: null,
  });
}

async function findLandingTeam() {
  const snapshot = await getUsersCollection().where('showOnLandingPage', '==', true).get();
  return snapshot.docs
    .map(mapUserDoc)
    .filter(Boolean)
    .filter((user) => !user.archived);
}

async function findDoctorSpecialties() {
  const snapshot = await getUsersCollection().where('role', '==', 'doctor').get();
  const specialties = new Set();

  snapshot.docs.forEach((doc) => {
    const data = doc.data() || {};
    if (data.archived) return;
    normalizeSpecialties(data).forEach((specialty) => {
      specialties.add(specialty);
    });
  });

  return [...specialties].sort((a, b) => a.localeCompare(b));
}

async function findDoctors({ specialty } = {}) {
  const snapshot = await getUsersCollection().where('role', '==', 'doctor').get();
  const normalizedFilter = String(specialty || '').trim().toLowerCase();

  return snapshot.docs
    .map(mapUserDoc)
    .filter(Boolean)
    .filter((user) => !user.archived)
    .map((user) => {
      const specialties = normalizeSpecialties(user);
      return {
        id: user.id,
        name: formatUserName(user),
        specialties,
        specialty: formatSpecialtiesLabel(specialties),
        photoURL: user.photoURL || '',
        description: user.landingDescription || '',
        availability: normalizeAvailability(user.availability),
      };
    })
    .filter((doctor) => {
      if (!normalizedFilter) return true;
      return doctor.specialties.some(
        (specialty) => specialty.toLowerCase() === normalizedFilter,
      );
    })
    .sort((a, b) => a.name.localeCompare(b.name));
}

const MAX_FCM_TOKENS = 20;

function normalizeFcmToken(token) {
  return String(token || '').trim();
}

function readFcmTokens(user) {
  const raw = user?.fcmTokens;
  if (!Array.isArray(raw)) return [];
  return [...new Set(raw.map(normalizeFcmToken).filter(Boolean))];
}

async function getFcmTokens(userId) {
  const user = await findById(userId);
  return readFcmTokens(user);
}

async function addFcmToken(userId, token) {
  const normalized = normalizeFcmToken(token);
  if (!userId || !normalized) {
    const error = new Error('FCM token is required');
    error.statusCode = 400;
    throw error;
  }

  const user = await findById(userId);
  if (!user) {
    const error = new Error('User not found');
    error.statusCode = 404;
    throw error;
  }

  const current = readFcmTokens(user);
  if (current.includes(normalized)) {
    return current;
  }

  const next = [...current, normalized].slice(-MAX_FCM_TOKENS);
  await getUsersCollection().doc(String(userId)).set(
    {
      fcmTokens: next,
      updatedAt: new Date(),
    },
    { merge: true },
  );
  return next;
}

async function removeFcmToken(userId, token) {
  const normalized = normalizeFcmToken(token);
  if (!userId || !normalized) {
    const error = new Error('FCM token is required');
    error.statusCode = 400;
    throw error;
  }

  const user = await findById(userId);
  if (!user) {
    const error = new Error('User not found');
    error.statusCode = 404;
    throw error;
  }

  await getUsersCollection().doc(String(userId)).set(
    {
      fcmTokens: FieldValue.arrayRemove(normalized),
      updatedAt: new Date(),
    },
    { merge: true },
  );

  return getFcmTokens(userId);
}

async function removeFcmTokens(userId, tokens) {
  const unique = [...new Set((tokens || []).map(normalizeFcmToken).filter(Boolean))];
  if (!userId || unique.length === 0) return getFcmTokens(userId);

  await getUsersCollection().doc(String(userId)).set(
    {
      fcmTokens: FieldValue.arrayRemove(...unique),
      updatedAt: new Date(),
    },
    { merge: true },
  );

  return getFcmTokens(userId);
}

module.exports = {
  findAll,
  findById,
  findByEmail,
  findByUid,
  findByIds,
  findLandingTeam,
  findDoctorSpecialties,
  findDoctors,
  formatUserName,
  normalizeSpecialties,
  formatSpecialtiesLabel,
  add,
  update,
  remove,
  archive,
  unarchive,
  getFcmTokens,
  addFcmToken,
  removeFcmToken,
  removeFcmTokens,
};
