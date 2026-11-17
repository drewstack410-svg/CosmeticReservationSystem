/**
 * Role model backed by Firestore
 * Collection: roles
 *
 * Document ID is the role key (e.g. "admin", "staff").
 */

const { getFirestore } = require('firebase-admin/firestore');
const { getFirebaseAdmin } = require('../config/firebaseAdmin');

const DEFAULT_ROLES = [
  {
    key: 'admin',
    label: 'Admin',
    description: 'Full access to the admin dashboard',
    permissions: ['theme', 'user', 'services', 'appointments', 'messages'],
    isSystem: true,
  },
  {
    key: 'doctor',
    label: 'Doctor',
    description: 'Clinical staff for appointments and patient care',
    permissions: ['appointments', 'messages'],
    isSystem: true,
  },
  {
    key: 'staff',
    label: 'Receptionist',
    description: 'Front desk — approve reservations and record payments',
    permissions: ['appointments', 'messages'],
    isSystem: true,
  },
];

function getRolesCollection() {
  getFirebaseAdmin();
  return getFirestore().collection('roles');
}

function mapRoleDoc(doc) {
  if (!doc || !doc.exists) return null;
  const data = doc.data() || {};
  return {
    id: doc.id,
    key: data.key || doc.id,
    ...data,
  };
}

function normalizeKey(key) {
  return String(key || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9_-]/g, '');
}

const PERMISSION_SCHEMA_VERSION = 6;
const DROPPED_PERMISSION_KEYS = new Set(['transact', 'pos']);

async function ensureDefaults() {
  const collection = getRolesCollection();
  const snapshot = await collection.limit(1).get();
  const now = new Date();

  if (snapshot.empty) {
    await Promise.all(
      DEFAULT_ROLES.map((role) =>
        collection.doc(role.key).set({
          ...role,
          permissionSchemaVersion: PERMISSION_SCHEMA_VERSION,
          createdAt: now,
          updatedAt: now,
        }),
      ),
    );
    return;
  }

  await Promise.all(
    DEFAULT_ROLES.map(async (role) => {
      const docRef = collection.doc(role.key);
      const doc = await docRef.get();
      if (!doc.exists) {
        await docRef.set({
          ...role,
          permissionSchemaVersion: PERMISSION_SCHEMA_VERSION,
          createdAt: now,
          updatedAt: now,
        });
        return;
      }

      const existing = doc.data() || {};
      const schemaVersion = Number(existing.permissionSchemaVersion) || 1;
      if (schemaVersion >= PERMISSION_SCHEMA_VERSION) return;

      // One-time upgrade: add new default permission keys without wiping custom toggles.
      const current = Array.isArray(existing.permissions) ? existing.permissions : [];
      const currentSet = new Set(current);
      const merged = [
        ...current.filter((key) => !DROPPED_PERMISSION_KEYS.has(key)),
        ...(role.permissions || []).filter((key) => !currentSet.has(key)),
      ];

      await docRef.set(
        {
          label: role.label || existing.label,
          description: role.description || existing.description,
          permissions: merged,
          permissionSchemaVersion: PERMISSION_SCHEMA_VERSION,
          updatedAt: now,
        },
        { merge: true },
      );
    }),
  );

  const allRoles = await collection.get();
  await Promise.all(
    allRoles.docs.map(async (doc) => {
      const existing = doc.data() || {};
      const schemaVersion = Number(existing.permissionSchemaVersion) || 1;
      if (schemaVersion >= PERMISSION_SCHEMA_VERSION) return;

      const current = Array.isArray(existing.permissions) ? existing.permissions : [];
      const next = current.filter((key) => !DROPPED_PERMISSION_KEYS.has(key));
      await doc.ref.set(
        {
          permissions: next,
          permissionSchemaVersion: PERMISSION_SCHEMA_VERSION,
          updatedAt: now,
        },
        { merge: true },
      );
    }),
  );
}

async function findAll() {
  await ensureDefaults();
  const snapshot = await getRolesCollection().orderBy('label').get();
  return snapshot.docs.map(mapRoleDoc).filter(Boolean);
}

async function findById(id) {
  if (!id) return null;
  const doc = await getRolesCollection().doc(String(id)).get();
  return mapRoleDoc(doc);
}

async function findByKey(key) {
  const normalized = normalizeKey(key);
  if (!normalized) return null;
  return findById(normalized);
}

async function resolveUniqueKey(label) {
  const base = normalizeKey(label);
  if (!base) return null;

  let candidate = base;
  let suffix = 2;
  while (await findByKey(candidate)) {
    candidate = `${base}-${suffix}`;
    suffix += 1;
  }
  return candidate;
}

async function add(data) {
  const now = new Date();
  const key = normalizeKey(data.key);
  if (!key) {
    throw new Error('Role key is required');
  }

  const existing = await findById(key);
  if (existing) {
    throw new Error('Role with this key already exists');
  }

  const payload = {
    key,
    label: String(data.label || key).trim(),
    description: String(data.description || '').trim(),
    permissions: Array.isArray(data.permissions) ? data.permissions : [],
    createdAt: now,
    updatedAt: now,
  };

  const docRef = getRolesCollection().doc(key);
  await docRef.set(payload);
  const doc = await docRef.get();
  return mapRoleDoc(doc);
}

async function update(id, data) {
  if (!id) return null;
  const docRef = getRolesCollection().doc(String(id));
  const existing = await docRef.get();
  if (!existing.exists) return null;

  const allowed = ['label', 'description', 'permissions'];
  const updateData = {};
  allowed.forEach((field) => {
    if (data[field] !== undefined) updateData[field] = data[field];
  });
  if (updateData.label !== undefined) {
    updateData.label = String(updateData.label).trim();
  }
  if (updateData.description !== undefined) {
    updateData.description = String(updateData.description).trim();
  }
  if (updateData.permissions !== undefined && !Array.isArray(updateData.permissions)) {
    updateData.permissions = [];
  }
  updateData.updatedAt = new Date();

  await docRef.update(updateData);
  const updated = await docRef.get();
  return mapRoleDoc(updated);
}

async function remove(id) {
  if (!id) return false;
  const docRef = getRolesCollection().doc(String(id));
  const existing = await docRef.get();
  if (!existing.exists) return false;
  await docRef.delete();
  return true;
}

module.exports = {
  DEFAULT_ROLES,
  normalizeKey,
  resolveUniqueKey,
  findAll,
  findById,
  findByKey,
  add,
  update,
  remove,
};
