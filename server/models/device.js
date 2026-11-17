/**
 * Licensed client devices — Firestore collection: devices
 * Each browser/machine gets its own document for DrewStack registration.
 */

const crypto = require('crypto');
const { getFirestore } = require('firebase-admin/firestore');
const { getFirebaseAdmin } = require('../config/firebaseAdmin');

const MAC_PATTERN = /^([0-9A-F]{2}:){5}[0-9A-F]{2}$/i;

function getDevicesCollection() {
  getFirebaseAdmin();
  return getFirestore().collection('devices');
}

function generateMacAddress() {
  const bytes = crypto.randomBytes(6);
  bytes[0] = (bytes[0] | 0x02) & 0xfe;
  return Array.from(bytes)
    .map((byte) => byte.toString(16).padStart(2, '0').toUpperCase())
    .join(':');
}

function buildDeviceName(macAddress) {
  const suffix = String(macAddress || '').replace(/:/g, '').slice(-8).toUpperCase();
  return suffix ? `DEVICE-${suffix}` : 'DEVICE';
}

function mapDeviceDoc(id, data) {
  return {
    id,
    deviceMac: MAC_PATTERN.test(data?.deviceMac || '') ? data.deviceMac.toUpperCase() : '',
    deviceName: String(data?.deviceName || '').trim(),
    createdAt: data?.createdAt || null,
    updatedAt: data?.updatedAt || null,
    lastSeenAt: data?.lastSeenAt || null,
  };
}

async function touchDevice(docRef) {
  const now = new Date();
  await docRef.set({ lastSeenAt: now, updatedAt: now }, { merge: true });
}

/**
 * @param {{ deviceId?: string, deviceMac?: string, deviceName?: string }} input
 */
async function resolveDevice(input = {}) {
  const requestedId = String(input.deviceId || '').trim();
  const collection = getDevicesCollection();

  if (requestedId) {
    const docRef = collection.doc(requestedId);
    const doc = await docRef.get();
    if (doc.exists) {
      await touchDevice(docRef);
      const fresh = await docRef.get();
      return mapDeviceDoc(requestedId, fresh.data());
    }
  }

  const requestedMac = String(input.deviceMac || '').trim().toUpperCase();
  const deviceMac = MAC_PATTERN.test(requestedMac) ? requestedMac : generateMacAddress();
  const deviceName = String(input.deviceName || '').trim() || buildDeviceName(deviceMac);
  const id = requestedId || crypto.randomUUID();
  const now = new Date();

  const payload = {
    deviceMac,
    deviceName,
    createdAt: now,
    updatedAt: now,
    lastSeenAt: now,
  };

  await collection.doc(id).set(payload);
  return mapDeviceDoc(id, payload);
}

async function listDevices() {
  const snapshot = await getDevicesCollection().orderBy('createdAt', 'desc').get();
  return snapshot.docs.map((doc) => mapDeviceDoc(doc.id, doc.data()));
}

module.exports = {
  resolveDevice,
  listDevices,
};
