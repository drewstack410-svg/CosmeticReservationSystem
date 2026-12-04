/**
 * DrewStack subscription licenses (email-keyed).
 * Collection: subscriptionLicenses
 * Doc id: normalized ownerEmail
 *
 * Model A (browser / SaaS): store webhook seatEmails + activations (no fingerprints).
 * @see DEVICE_ACTIVATION_OTHER_SYSTEMS.md
 * @see LICENSE_INTEGRATION.md
 * @see LICENSE_SEAT_EMAILS.md
 */

const { db } = require('../config/firestore');

const COLLECTION = 'subscriptionLicenses';

function licensesCol() {
  return db().collection(COLLECTION);
}

function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase();
}

function normalizeActivations(list) {
  if (!Array.isArray(list)) return [];
  return list.map((item) => {
    const status = String(item?.status || '').trim().toLowerCase();
    const pending = status === 'pending' || item?.activated === false;
    const revoked = status === 'revoked' || Boolean(item?.revokedAt);
    return {
      id: String(item?.id || '').trim(),
      email: normalizeEmail(item?.email),
      desktopName: String(item?.desktopName || item?.computerName || item?.hostname || item?.deviceName || '').trim(),
      registeredAt: item?.registeredAt || item?.activatedAt || null,
      activatedAt: item?.activatedAt || null,
      status: pending ? 'pending' : revoked ? 'revoked' : 'active',
      activated: !pending && !revoked,
      online: Boolean(item?.online),
    };
  }).filter((item) => item.id || item.desktopName || item.email);
}

function activationMatches(left, right) {
  if (!left || !right) return false;
  if (left.id && right.id) return left.id === right.id;
  if (!left.email || !right.email) return false;
  if (left.desktopName && right.desktopName) {
    return left.email === right.email && left.desktopName === right.desktopName;
  }
  return false;
}

/**
 * Merge a single activation/deactivation event when the full activations[] list is omitted.
 */
function applyActivationEvent(existing, activation, event = '') {
  const incoming = normalizeActivations([activation])[0];
  if (!incoming) return Array.isArray(existing) ? existing : [];

  const list = Array.isArray(existing) ? [...existing] : [];
  const matchIndex = list.findIndex((item) => activationMatches(item, incoming));
  const eventKey = String(event || '').toLowerCase();
  const deactivated = eventKey.includes('deactivation')
    || activation?.activated === false
    || activation?.deactivated === true;

  if (deactivated) {
    if (matchIndex >= 0) {
      list.splice(matchIndex, 1);
      return list;
    }
    if (incoming.email) {
      const byEmail = list.filter((item) => item.email === incoming.email);
      if (byEmail.length === 1) {
        return list.filter((item) => item.email !== incoming.email);
      }
    }
    return list;
  }

  if (matchIndex >= 0) {
    list[matchIndex] = { ...list[matchIndex], ...incoming };
    return list;
  }

  list.push(incoming);
  return list;
}

function normalizePlatforms(list) {
  if (!Array.isArray(list)) return [];
  return list.map((item) => ({
    name: String(item?.name || '').trim(),
    url: String(item?.url || '').trim(),
  })).filter((item) => item.name || item.url);
}

/**
 * Plan feature flags from DrewStack (boolean / number / string).
 * Example: { name: "Landing Page", value: true, dataType: "boolean" }
 */
function normalizeLimitations(list) {
  if (!Array.isArray(list)) return [];
  return list.map((item) => {
    if (!item || typeof item !== 'object') return null;
    const name = String(item.name || '').trim();
    if (!name) return null;
    return {
      name,
      value: item.value,
      dataType: String(item.dataType || typeof item.value || '').trim(),
    };
  }).filter(Boolean);
}

function normalizeInclusions(list) {
  if (!Array.isArray(list)) return [];
  return list
    .map((item) => (typeof item === 'string' ? item.trim() : String(item?.name || item?.label || '').trim()))
    .filter(Boolean);
}

/**
 * Normalize seatEmails from webhook / API.
 * Accepts objects ({ email, deviceLimit|devices|deviceCount }) or legacy strings.
 */
function normalizeSeatEmails(list, { ownerEmail = '', userLimit = null } = {}) {
  if (!Array.isArray(list) || list.length === 0) {
    const fallback = normalizeEmail(ownerEmail);
    if (!fallback) return [];
    const limit = Number(userLimit);
    return [{
      email: fallback,
      deviceLimit: Number.isFinite(limit) && limit >= 1 ? Math.floor(limit) : 1,
    }];
  }

  const seen = new Set();
  const seats = [];
  for (const entry of list) {
    const email = normalizeEmail(
      typeof entry === 'string' ? entry : (entry?.email || ''),
    );
    if (!email || seen.has(email)) continue;
    seen.add(email);

    let deviceLimit = 1;
    if (typeof entry === 'object' && entry) {
      const raw = entry.deviceLimit ?? entry.devices ?? entry.deviceCount;
      const n = Number(raw);
      deviceLimit = Number.isFinite(n) && n >= 1 ? Math.floor(n) : 1;
    }

    const seat = { email, deviceLimit };
    if (typeof entry === 'object' && entry) {
      const userId = String(entry.userId || '').trim();
      const displayName = String(entry.displayName || '').trim();
      if (userId) seat.userId = userId;
      if (displayName) seat.displayName = displayName;
    }
    seats.push(seat);
  }
  return seats;
}

function sanitizeLicense(id, data = {}) {
  const ownerEmail = normalizeEmail(data.ownerEmail || id);
  const userLimit = data.userLimit != null ? Number(data.userLimit) : null;
  const seatEmails = normalizeSeatEmails(data.seatEmails, { ownerEmail, userLimit });
  const devicesAllocated = seatEmails.reduce((sum, seat) => sum + (seat.deviceLimit || 0), 0);

  return {
    id: ownerEmail,
    ownerEmail,
    status: String(data.status || '').trim().toLowerCase(),
    plan: String(data.plan || '').trim(),
    planId: String(data.planId || '').trim(),
    billingCycle: String(data.billingCycle || '').trim(),
    userLimit,
    activationCount: data.activationCount != null ? Number(data.activationCount) : null,
    slotsAvailable: data.slotsAvailable != null ? Number(data.slotsAvailable) : null,
    devicesAllocated,
    seatEmails,
    subscribedAt: data.subscribedAt || null,
    activatedAt: data.activatedAt || null,
    expiresAt: data.expiresAt || null,
    expiredAt: data.expiredAt || null,
    renewalPending: Boolean(data.renewalPending),
    systemId: String(data.systemId || '').trim(),
    systemName: String(data.systemName || '').trim(),
    licenseId: String(data.licenseId || '').trim(),
    subscriptionItemId: String(data.subscriptionItemId || data.id || '').trim(),
    platforms: normalizePlatforms(data.platforms),
    activations: normalizeActivations(data.activations),
    limitations: normalizeLimitations(data.limitations),
    inclusions: normalizeInclusions(data.inclusions),
    lastEvent: String(data.lastEvent || '').trim(),
    lastWebhookAt: data.lastWebhookAt != null ? data.lastWebhookAt : null,
    updatedAt: data.updatedAt != null ? data.updatedAt : null,
    createdAt: data.createdAt != null ? data.createdAt : null,
  };
}

async function findByOwnerEmail(email) {
  const key = normalizeEmail(email);
  if (!key) return null;
  const doc = await licensesCol().doc(key).get();
  if (!doc.exists) return null;
  return sanitizeLicense(doc.id, doc.data());
}

async function findActiveBySystemId(systemId) {
  const want = String(systemId || '').trim();
  const snap = await licensesCol().where('status', '==', 'active').get();
  const list = snap.docs.map((doc) => sanitizeLicense(doc.id, doc.data()));
  if (!want) return list;
  return list.filter((item) => String(item.systemId || '').trim() === want);
}

async function findAll() {
  const snap = await licensesCol().get();
  return snap.docs.map((doc) => sanitizeLicense(doc.id, doc.data()));
}

/**
 * Upsert subscription snapshot from DrewStack webhook / live verify.
 * Always replaces seatEmails when the payload includes them (including empty array).
 * Activations are replaced only when a full list is provided; otherwise a single
 * activation event is merged so heartbeats stay idempotent.
 */
async function upsertFromSubscription({
  subscription = {},
  activations,
  activation,
  event = '',
} = {}) {
  const ownerEmail = normalizeEmail(subscription.ownerEmail);
  if (!ownerEmail) {
    const err = new Error('ownerEmail required');
    err.status = 400;
    throw err;
  }

  const now = Date.now();
  const existing = await findByOwnerEmail(ownerEmail);
  const existingActivations = Array.isArray(existing?.activations) ? existing.activations : [];

  const hasSeatEmailsField = Object.prototype.hasOwnProperty.call(subscription, 'seatEmails');
  const nextSeatEmails = hasSeatEmailsField
    ? normalizeSeatEmails(subscription.seatEmails, {
      ownerEmail,
      userLimit: subscription.userLimit != null ? subscription.userLimit : existing?.userLimit,
    })
    : (existing?.seatEmails || normalizeSeatEmails(null, {
      ownerEmail,
      userLimit: subscription.userLimit != null ? subscription.userLimit : existing?.userLimit,
    }));

  let nextActivations = existingActivations;
  if (Array.isArray(activations)) {
    nextActivations = normalizeActivations(activations);
  } else if (Array.isArray(subscription.activations)) {
    nextActivations = normalizeActivations(subscription.activations);
  } else if (activation && typeof activation === 'object') {
    nextActivations = applyActivationEvent(existingActivations, activation, event);
  }

  const eventKey = String(event || '').toLowerCase();
  const reportedCount = subscription.activationCount != null
    ? Number(subscription.activationCount)
    : null;
  // Last device removed: trust DrewStack count / empty list over a stale local snapshot.
  if (
    eventKey.includes('deactivation')
    && (
      (Number.isFinite(reportedCount) && reportedCount <= 0)
      || (Array.isArray(activations) && activations.length === 0)
      || (Array.isArray(subscription.activations) && subscription.activations.length === 0)
    )
  ) {
    nextActivations = [];
  }

  const nextActivationCount = Number.isFinite(reportedCount)
    ? reportedCount
    : nextActivations.length;
  const nextUserLimit = subscription.userLimit != null ? subscription.userLimit : existing?.userLimit;
  const nextSlotsAvailable = subscription.slotsAvailable != null
    ? Number(subscription.slotsAvailable)
    : (nextUserLimit != null
      ? Math.max(0, Number(nextUserLimit) - Number(nextActivationCount || 0))
      : existing?.slotsAvailable);

  const hasOwn = (key) => Object.prototype.hasOwnProperty.call(subscription, key);
  const pick = (key, existingValue) => {
    if (!hasOwn(key)) return existingValue ?? null;
    const value = subscription[key];
    if (value === undefined || value === '') return null;
    return value;
  };

  const nextStatus = subscription.status != null
    ? String(subscription.status).trim().toLowerCase()
    : (existing?.status || '');
  let activatedAt = pick('activatedAt', existing?.activatedAt);
  let expiresAt = pick('expiresAt', existing?.expiresAt);
  let expiredAt = pick('expiredAt', existing?.expiredAt);
  let renewalPending = hasOwn('renewalPending')
    ? Boolean(subscription.renewalPending)
    : Boolean(existing?.renewalPending);

  // A successful renew sets status back to active and clears the old period end.
  // subscribedAt stays as the original purchase date and must not be reused as expiry.
  if (nextStatus === 'active') {
    if (!hasOwn('renewalPending')) renewalPending = false;
    if (!hasOwn('expiredAt')) expiredAt = null;
    if (!hasOwn('expiresAt')) expiresAt = null;
  }

  const next = sanitizeLicense(ownerEmail, {
    ...existing,
    ownerEmail,
    status: nextStatus || existing?.status,
    plan: subscription.plan != null ? subscription.plan : existing?.plan,
    planId: subscription.planId != null ? subscription.planId : existing?.planId,
    billingCycle: subscription.billingCycle != null ? subscription.billingCycle : existing?.billingCycle,
    userLimit: nextUserLimit,
    activationCount: nextActivationCount,
    slotsAvailable: nextSlotsAvailable,
    subscribedAt: subscription.subscribedAt != null ? subscription.subscribedAt : existing?.subscribedAt,
    activatedAt,
    expiresAt,
    expiredAt,
    renewalPending,
    systemId: subscription.systemId != null ? subscription.systemId : existing?.systemId,
    systemName: subscription.systemName != null ? subscription.systemName : existing?.systemName,
    licenseId: subscription.licenseId != null ? subscription.licenseId : existing?.licenseId,
    subscriptionItemId: subscription.id != null ? subscription.id : existing?.subscriptionItemId,
    platforms: subscription.platforms != null ? subscription.platforms : existing?.platforms,
    seatEmails: nextSeatEmails,
    activations: nextActivations,
    limitations: subscription.limitations != null
      ? subscription.limitations
      : (subscription.planDetails?.limitations != null
        ? subscription.planDetails.limitations
        : existing?.limitations),
    inclusions: subscription.inclusions != null
      ? subscription.inclusions
      : (subscription.planDetails?.inclusions != null
        ? subscription.planDetails.inclusions
        : existing?.inclusions),
    lastEvent: event,
    lastWebhookAt: now,
    updatedAt: now,
    createdAt: existing?.createdAt || now,
  });

  await licensesCol().doc(ownerEmail).set(next, { merge: true });
  return next;
}

module.exports = {
  normalizeEmail,
  normalizeSeatEmails,
  normalizeActivations,
  applyActivationEvent,
  normalizePlatforms,
  normalizeLimitations,
  normalizeInclusions,
  sanitizeLicense,
  findByOwnerEmail,
  findActiveBySystemId,
  findAll,
  upsertFromSubscription,
};
