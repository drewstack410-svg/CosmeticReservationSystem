/**
 * Email + seat-email DrewStack licensing helpers.
 * Browser / SaaS uses Model A: webhook + seat email match (no device verify).
 * @see HOW_TO_INTEGRATE_LICENSE_OTHER_SYSTEMS.md
 * @see LICENSE_QR_INTEGRATION.md
 */

const subscriptionLicenseModel = require('../models/subscriptionLicense');
const licenseLoginSessionModel = require('../models/licenseLoginSession');
const { isLicensingEnabled } = require('../config/license');

const LICENSE_API_BASE = (
  process.env.LICENSE_API_URL || 'https://drew-stack-main-server.vercel.app'
).replace(/\/$/, '');

const LICENSE_SYSTEM_ID = String(process.env.LICENSE_SYSTEM_ID || '').trim();
const LICENSE_FETCH_TIMEOUT_MS = Number(process.env.LICENSE_FETCH_TIMEOUT_MS) || 45000;

function getLicenseSystemId() {
  return LICENSE_SYSTEM_ID;
}

function belongsToThisSystem(record) {
  if (!LICENSE_SYSTEM_ID) return true;
  const actual = String(record?.systemId || '').trim();
  if (!actual) return false;
  return actual === LICENSE_SYSTEM_ID;
}

function parseLicenseDate(value) {
  if (value === undefined || value === null || value === '') return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date;
}

function addBillingPeriod(date, billingCycle) {
  const result = new Date(date);
  const cycle = String(billingCycle || 'monthly').toLowerCase();
  if (cycle === 'annual' || cycle === 'yearly') {
    result.setFullYear(result.getFullYear() + 1);
    return result;
  }
  result.setMonth(result.getMonth() + 1);
  return result;
}

/**
 * Current period end.
 * DrewStack renewals keep subscribedAt and restart the period from activatedAt.
 * @see docs/SUBSCRIPTION_RENEWAL.md
 */
function getRecordPeriodEnd(record) {
  if (!record) return null;
  const activatedAt = parseLicenseDate(record.activatedAt);
  const explicitEnd = parseLicenseDate(record.expiresAt);
  if (explicitEnd && (!activatedAt || explicitEnd.getTime() > activatedAt.getTime())) {
    return explicitEnd;
  }
  if (activatedAt) return addBillingPeriod(activatedAt, record.billingCycle);

  const status = String(record.status || '').toLowerCase();
  const subscribedAt = parseLicenseDate(record.subscribedAt);
  const subscribedEnd = subscribedAt
    ? addBillingPeriod(subscribedAt, record.billingCycle)
    : null;
  if (status === 'expired') {
    return parseLicenseDate(record.expiredAt) || subscribedEnd;
  }
  if (subscribedEnd && subscribedEnd.getTime() >= Date.now()) return subscribedEnd;
  return null;
}

function isRecordExpired(record) {
  if (!record) return false;
  const status = String(record.status || '').toLowerCase();
  if (status === 'expired' || status === 'cancelled' || status === 'canceled') return true;
  if (status === 'pending' || status === 'active' || !status) {
    // Lifetime licenses stay pending until an email is activated. That is not expiry.
  } else if (status && status !== 'active') return true;

  const expiration = getRecordPeriodEnd(record);
  if (!expiration) return false;
  return expiration.getTime() < Date.now();
}

function hasActivatedSeat(record) {
  if (!record) return false;
  if (Array.isArray(record.activations) && record.activations.some(isActivationRecordActive)) return true;
  return false;
}

function isActivationRecordActive(entry) {
  if (!entry) return false;
  const status = String(entry.status || '').toLowerCase();
  if (status === 'pending' || status === 'revoked') return false;
  if (entry.activated === false || entry.revokedAt) return false;
  return Boolean(entry.email);
}

function isSubscriptionActiveStatus(record) {
  if (!record) return false;
  if (!belongsToThisSystem(record)) return false;
  const status = String(record.status || '').toLowerCase();
  if (status !== 'active' && status !== 'pending') return false;
  if (isRecordExpired(record)) return false;
  return true;
}

/**
 * Resolve seat emails for a subscription (legacy: ownerEmail owns full userLimit).
 */
function resolveSeatEmails(record) {
  return subscriptionLicenseModel.normalizeSeatEmails(record?.seatEmails, {
    ownerEmail: record?.ownerEmail,
    userLimit: record?.userLimit,
  });
}

/**
 * Find seat entry for a login email.
 * @returns {{ email: string, deviceLimit: number } | null}
 */
function findSeat(loginEmail, record) {
  const email = subscriptionLicenseModel.normalizeEmail(loginEmail);
  if (!email || !record) return null;
  const seats = resolveSeatEmails(record);
  return seats.find((seat) => seat.email === email) || null;
}

function deviceLimitFor(loginEmail, record) {
  const seat = findSeat(loginEmail, record);
  if (!seat) return 0;
  return Math.max(1, Number(seat.deviceLimit) || 1);
}

function activationsForEmail(loginEmail, record) {
  const email = subscriptionLicenseModel.normalizeEmail(loginEmail);
  if (!email || !Array.isArray(record?.activations)) return [];
  return record.activations.filter((item) => item.email === email);
}

function activationCountForEmail(loginEmail, record) {
  return activationsForEmail(loginEmail, record).filter(isActivationRecordActive).length;
}

function hasActivatedSeatForEmail(loginEmail, record) {
  if (!record) return false;
  const email = subscriptionLicenseModel.normalizeEmail(loginEmail);
  if (email) return activationCountForEmail(email, record) > 0;
  return hasActivatedSeat(record);
}

/**
 * Staff access: active subscription and an authorized seat email.
 * Device QR activation is not required.
 */
function isLicensedForEmail(loginEmail, record) {
  if (!isSubscriptionActiveStatus(record)) return false;
  return Boolean(findSeat(loginEmail, record));
}

/** Clinic has an active subscription (used for patient/customer access). */
function isClinicLicensed(record) {
  return isSubscriptionActiveStatus(record);
}

function isAwaitingActivation() {
  return false;
}

function isCustomerRole(role) {
  const key = String(role || '').toLowerCase().trim();
  return key === 'customer' || key === 'patient' || key === 'client';
}

/**
 * Shape stored/live data into the client license profile.
 */
function toLicenseProfile(record, {
  matchedByEmail = false,
  source = 'webhook',
  loginEmail = '',
  seat = null,
} = {}) {
  if (!record) return null;
  const status = String(record.status || '').toLowerCase();
  const seats = resolveSeatEmails(record);
  const matchedSeat = seat || (loginEmail ? findSeat(loginEmail, record) : null);
  const email = subscriptionLicenseModel.normalizeEmail(loginEmail);
  const seatDeviceLimit = matchedSeat
    ? Math.max(1, Number(matchedSeat.deviceLimit) || 1)
    : null;
  const seatActivationCount = email ? activationCountForEmail(email, record) : null;
  const loginSlots = seatActivationCount != null ? seatActivationCount : 0;
  const licensedForLogin = email
    ? isLicensedForEmail(email, record)
    : isClinicLicensed(record);
  const seatEmailsWithUsage = seats.map((entry) => {
    const used = activationCountForEmail(entry.email, record);
    const limit = Math.max(1, Number(entry.deviceLimit) || 1);
    return {
      ...entry,
      activationCount: used,
      loginSlots: used,
      slotsAvailable: Math.max(0, limit - used),
    };
  });

  return {
    valid: licensedForLogin,
    subscriptionStatus: status || (isClinicLicensed(record) ? 'active' : 'inactive'),
    ownerEmail: record.ownerEmail || '',
    systemId: record.systemId || '',
    systemName: record.systemName || '',
    plan: record.plan || '',
    planId: record.planId || '',
    billingCycle: record.billingCycle || '',
    userLimit: record.userLimit,
    registeredCount: record.activationCount,
    activationCount: record.activationCount,
    slotsAvailable: record.slotsAvailable,
    devicesAllocated: record.devicesAllocated != null
      ? record.devicesAllocated
      : seats.reduce((sum, s) => sum + (s.deviceLimit || 0), 0),
    seatEmails: seatEmailsWithUsage,
    subscribedAt: record.subscribedAt || null,
    activatedAt: record.activatedAt || null,
    expiresAt: record.expiresAt || null,
    expiredAt: record.expiredAt || null,
    renewalPending: Boolean(record.renewalPending),
    licenseId: record.licenseId || '',
    subscriptionItemId: record.subscriptionItemId || '',
    platforms: Array.isArray(record.platforms) ? record.platforms : [],
    subscriptionPlatforms: Array.isArray(record.platforms) ? record.platforms : [],
    activations: Array.isArray(record.activations) ? record.activations : [],
    hasActivation: hasActivatedSeat(record),
    awaitingActivation: isAwaitingActivation(record),
    matchedByEmail: Boolean(matchedByEmail || matchedSeat),
    matchedSeatEmail: matchedSeat?.email || '',
    seatDeviceLimit,
    seatActivationCount,
    loginSlots,
    seatAtDeviceLimit: seatDeviceLimit != null && seatActivationCount != null
      ? seatActivationCount >= seatDeviceLimit
      : false,
    deviceLimitFull: false,
    notOnSeatList: Boolean(email) && isClinicLicensed(record) && !matchedSeat,
    source,
    planDetails: {
      name: record.plan || '',
      billingCycle: record.billingCycle || '',
      userLimit: record.userLimit,
      subscriptionPlatforms: Array.isArray(record.platforms) ? record.platforms : [],
      limitations: Array.isArray(record.limitations) ? record.limitations : [],
      inclusions: Array.isArray(record.inclusions) ? record.inclusions : [],
    },
    systemDetails: {
      name: record.systemName || '',
    },
  };
}

async function buildResolveResult(record, {
  loginEmail = '',
  role = '',
  source = 'webhook',
  sessionId = '',
  uid = '',
} = {}) {
  const email = subscriptionLicenseModel.normalizeEmail(loginEmail);
  const seat = email ? findSeat(email, record) : null;
  const clinicActive = isClinicLicensed(record);
  const awaitingActivation = false;
  const loginSlots = email ? 1 : 0;
  const isCustomer = isCustomerRole(role);

  let licensed = false;
  let deviceLimitFull = false;
  let activeLogins = 0;

  if (clinicActive) {
    if (!email) {
      licensed = false;
    } else if (isCustomer) {
      licensed = true;
    } else if (!seat) {
      licensed = false;
    } else {
      licensed = true;
      activeLogins = 1;
    }
  }

  const expired = !clinicActive && Boolean(record?.status || record?.subscribedAt);
  const profile = toLicenseProfile(record, {
    matchedByEmail: Boolean(seat),
    source,
    loginEmail: email,
    seat,
  });
  if (profile) {
    profile.valid = licensed;
    profile.awaitingActivation = awaitingActivation && !isCustomer;
    profile.hasActivation = isCustomer
      ? hasActivatedSeat(record)
      : hasActivatedSeatForEmail(email, record);
    profile.loginSlots = loginSlots;
    profile.activeLogins = activeLogins;
    profile.loginsAvailable = Math.max(0, loginSlots - activeLogins);
    profile.deviceLimitFull = Boolean(deviceLimitFull);
  }

  return {
    licensed,
    expired,
    awaitingActivation: awaitingActivation && !isCustomer,
    notOnSeatList: Boolean(email) && clinicActive && !isCustomer && !seat,
    deviceLimitFull: Boolean(deviceLimitFull),
    profile,
    record,
    seat,
  };
}

/**
 * Resolve license for this deployment / login email.
 * Staff: must match seatEmails (legacy fallback: ownerEmail).
 * Patients (customer role): licensed when clinic subscription is active.
 */
async function pullLicenseFromDrewStack(email) {
  const normalized = subscriptionLicenseModel.normalizeEmail(email);
  if (!normalized || !LICENSE_SYSTEM_ID) return null;
  try {
    const json = await drewstackGet(
      `/api/systems/${encodeURIComponent(LICENSE_SYSTEM_ID)}/license?email=${encodeURIComponent(normalized)}`,
    );
    const subscription = json?.data?.subscription;
    if (!subscription?.ownerEmail) return null;
    return subscriptionLicenseModel.upsertFromSubscription({
      subscription,
      activations: json.data.activations,
      event: 'subscription.activation',
    });
  } catch (err) {
    console.warn('DrewStack license lookup failed:', err.message);
    return null;
  }
}

async function resolveLicense({ email = '', role = '', sessionId = '', uid = '' } = {}) {
  const normalizedEmail = subscriptionLicenseModel.normalizeEmail(email);
  if (normalizedEmail) {
    await pullLicenseFromDrewStack(normalizedEmail);
  }
  const all = await subscriptionLicenseModel.findAll();
  const forSystem = all.filter((item) => belongsToThisSystem(item));
  const activeForSystem = forSystem.filter((item) => isSubscriptionActiveStatus(item));

  // Prefer a subscription that lists this login as a seat.
  if (normalizedEmail) {
    const seated = activeForSystem.find((item) => findSeat(normalizedEmail, item));
    if (seated) {
      const synced = await syncRecordFromLivePlan(seated);
      return buildResolveResult(synced, {
        loginEmail: normalizedEmail,
        role,
        source: 'webhook',
        sessionId,
        uid,
      });
    }

    // Owner-keyed doc even if not active / not seated — useful for messaging.
    const byOwner = forSystem.find((item) => item.ownerEmail === normalizedEmail);
    if (byOwner && !activeForSystem.length) {
      const synced = await syncRecordFromLivePlan(byOwner);
      return buildResolveResult(synced, {
        loginEmail: normalizedEmail,
        role,
        source: 'webhook',
        sessionId,
        uid,
      });
    }
  }

  if (activeForSystem.length > 0) {
    const synced = await syncRecordFromLivePlan(activeForSystem[0]);
    return buildResolveResult(synced, {
      loginEmail: normalizedEmail,
      role,
      source: 'webhook',
      sessionId,
      uid,
    });
  }

  if (forSystem.length > 0) {
    const record = normalizedEmail
      ? (forSystem.find((item) => item.ownerEmail === normalizedEmail) || forSystem[0])
      : forSystem[0];
    const synced = await syncRecordFromLivePlan(record);
    return buildResolveResult(synced, {
      loginEmail: normalizedEmail,
      role,
      source: 'webhook',
      sessionId,
      uid,
    });
  }

  return {
    licensed: false,
    expired: false,
    awaitingActivation: false,
    notOnSeatList: false,
    deviceLimitFull: false,
    profile: null,
    record: null,
    seat: null,
  };
}

/**
 * Free every other login slot for this email, then claim this browser.
 * Retries once if a leftover heartbeat recreates a slot between delete and claim.
 */
async function takeOverLoginSession({
  email = '',
  role = '',
  sessionId = '',
  uid = '',
} = {}) {
  const normalized = subscriptionLicenseModel.normalizeEmail(email);
  const sid = String(sessionId || '').trim();
  if (!normalized || !sid) {
    const err = new Error('A browser session is required to use this device.');
    err.status = 400;
    throw err;
  }

  await licenseLoginSessionModel.releaseOtherLoginSlots({
    email: normalized,
    keepSessionId: sid,
  });

  let result = await resolveLicense({
    email: normalized,
    role,
    sessionId: sid,
    uid,
  });

  if (result.deviceLimitFull) {
    await licenseLoginSessionModel.releaseOtherLoginSlots({
      email: normalized,
      keepSessionId: sid,
    });
    result = await resolveLicense({
      email: normalized,
      role,
      sessionId: sid,
      uid,
    });
  }

  return result;
}

async function drewstackRequest(path, body, { headers: extraHeaders = {} } = {}) {
  const url = `${LICENSE_API_BASE}${path}`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), LICENSE_FETCH_TIMEOUT_MS);

  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
        ...extraHeaders,
      },
      body: JSON.stringify(body || {}),
      signal: controller.signal,
    });

    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err = new Error(
        json?.message || json?.error || `DrewStack request failed (${res.status})`,
      );
      err.status = res.status;
      err.data = json?.data || json;
      throw err;
    }
    return json;
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Probe DrewStack once at startup and log whether this server can already reach it.
 */
async function logDrewStackConnection() {
  if (!isLicensingEnabled()) {
    console.log('DrewStack: licensing disabled');
    return;
  }

  const path = LICENSE_SYSTEM_ID
    ? `/api/systems/${encodeURIComponent(LICENSE_SYSTEM_ID)}`
    : '/';

  try {
    await drewstackGet(path);
    console.log(
      LICENSE_SYSTEM_ID
        ? `DrewStack: connected (${LICENSE_API_BASE}, system ${LICENSE_SYSTEM_ID})`
        : `DrewStack: connected (${LICENSE_API_BASE})`,
    );
  } catch (err) {
    console.log(`DrewStack: not connected (${LICENSE_API_BASE}) — ${err.message}`);
  }
}

async function drewstackGet(path, { headers: extraHeaders = {} } = {}) {
  const url = `${LICENSE_API_BASE}${path}`;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), LICENSE_FETCH_TIMEOUT_MS);

  try {
    const res = await fetch(url, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
        ...extraHeaders,
      },
      signal: controller.signal,
    });

    const json = await res.json().catch(() => ({}));
    if (!res.ok) {
      const err = new Error(
        json?.message || json?.error || `DrewStack request failed (${res.status})`,
      );
      err.status = res.status;
      err.data = json?.data || json;
      throw err;
    }
    return json;
  } finally {
    clearTimeout(timer);
  }
}

/** In-memory cache so status polls (≈10s) do not hammer DrewStack. */
const PLAN_CACHE_TTL_MS = Number(process.env.LICENSE_PLAN_CACHE_MS) || 60 * 1000;
let pricingPlansCache = {
  systemId: '',
  at: 0,
  plans: null,
};

/**
 * Live plan catalog from DrewStack public system API.
 * Plan limitation edits land here even when no Platform URL webhook fires.
 */
async function fetchSystemPricingPlans(systemId = LICENSE_SYSTEM_ID) {
  const sid = String(systemId || LICENSE_SYSTEM_ID || '').trim();
  if (!sid) return [];

  const now = Date.now();
  if (
    pricingPlansCache.systemId === sid
    && Array.isArray(pricingPlansCache.plans)
    && (now - pricingPlansCache.at) < PLAN_CACHE_TTL_MS
  ) {
    return pricingPlansCache.plans;
  }

  const json = await drewstackGet(`/api/systems/${encodeURIComponent(sid)}`);
  const plans = Array.isArray(json?.data?.pricingPlans) ? json.data.pricingPlans : [];
  pricingPlansCache = {
    systemId: sid,
    at: now,
    plans,
  };
  return plans;
}

function findMatchingPricingPlan(record, plans) {
  if (!record || !Array.isArray(plans) || plans.length === 0) return null;
  const planId = String(record.planId || '').trim();
  const planName = String(record.plan || '').trim().toLowerCase();

  if (planId) {
    const byId = plans.find((plan) => String(plan?.id || '').trim() === planId);
    if (byId) return byId;
  }
  if (planName) {
    const byName = plans.find(
      (plan) => String(plan?.name || '').trim().toLowerCase() === planName,
    );
    if (byName) return byName;
  }
  if (plans.length === 1) return plans[0];
  return null;
}

function stableJson(value) {
  try {
    return JSON.stringify(value ?? null);
  } catch {
    return '';
  }
}

/**
 * Keep local subscriptionLicenses.*.limitations / inclusions aligned with the
 * live DrewStack plan definition for this system.
 */
async function syncRecordFromLivePlan(record) {
  if (!record?.ownerEmail) return record;

  try {
    const plans = await fetchSystemPricingPlans(record.systemId || LICENSE_SYSTEM_ID);
    const plan = findMatchingPricingPlan(record, plans);
    if (!plan) return record;

    const nextLimitations = subscriptionLicenseModel.normalizeLimitations(plan.limitations);
    const nextInclusions = subscriptionLicenseModel.normalizeInclusions(plan.inclusions);
    const nextPlanName = String(plan.name || record.plan || '').trim();
    const nextPlanId = String(plan.id || record.planId || '').trim();

    const unchanged = (
      stableJson(record.limitations || []) === stableJson(nextLimitations)
      && stableJson(record.inclusions || []) === stableJson(nextInclusions)
      && String(record.plan || '') === nextPlanName
      && String(record.planId || '') === nextPlanId
    );
    if (unchanged) return record;

    return subscriptionLicenseModel.upsertFromSubscription({
      subscription: {
        ownerEmail: record.ownerEmail,
        systemId: record.systemId,
        plan: nextPlanName || record.plan,
        planId: nextPlanId || record.planId,
        limitations: nextLimitations,
        inclusions: nextInclusions,
      },
      event: 'plan.sync',
    });
  } catch (err) {
    console.warn('[license] plan sync skipped:', err.message || err);
    return record;
  }
}

/**
 * Optional live lookup / Model B seat claim.
 * Browser/SaaS (Model A) should omit hardwareFingerprint — DrewStack verify
 * requires a fingerprint to claim a device, so email-only live checks fall back
 * to the local webhook store.
 */
async function liveVerifyByEmail({
  email,
  role = '',
  hardwareFingerprint = '',
  desktopName = '',
  systemId = LICENSE_SYSTEM_ID,
  claimDevice = false,
  sessionId = '',
  uid = '',
} = {}) {
  const loginEmail = subscriptionLicenseModel.normalizeEmail(email);
  if (!loginEmail) {
    const err = new Error('Email is required');
    err.status = 400;
    throw err;
  }

  const fingerprint = String(hardwareFingerprint || '').trim();
  const shouldClaimDevice = Boolean(claimDevice && fingerprint);

  if (!shouldClaimDevice) {
    const resolved = await resolveLicense({
      email: loginEmail,
      role,
      sessionId,
      uid,
    });
    if (!resolved.record) {
      const err = new Error(
        'No local subscription snapshot yet. Wait for the DrewStack Platform URL webhook, or activate a device with the license QR / DrewStack app.',
      );
      err.status = 404;
      throw err;
    }
    return {
      ...resolved,
      raw: null,
    };
  }

  const payload = {
    email: loginEmail,
    hardwareFingerprint: fingerprint,
  };
  if (systemId) payload.systemId = systemId;
  if (desktopName) payload.desktopName = desktopName;

  const json = await drewstackRequest('/api/systems/licenses/verify', payload);
  const data = json?.data && typeof json.data === 'object' ? json.data : {};

  const subscription = {
    id: data.subscriptionItemId || data.subscriptionId || data.id || '',
    licenseId: data.licenseId || '',
    systemId: data.systemId || systemId || '',
    systemName: data.systemName || '',
    ownerEmail: data.ownerEmail || loginEmail,
    plan: data.plan || data.planName || '',
    planId: data.planId || '',
    billingCycle: data.billingCycle || '',
    status: data.subscriptionStatus || data.status || '',
    userLimit: data.userLimit,
    activationCount: data.activationCount ?? data.registeredCount,
    slotsAvailable: data.slotsAvailable,
    subscribedAt: data.subscribedAt || null,
    activatedAt: data.activatedAt || null,
    expiresAt: data.expiresAt || null,
    expiredAt: data.expiredAt || null,
    renewalPending: data.renewalPending,
    platforms: data.platforms || data.subscriptionPlatforms || [],
    seatEmails: data.seatEmails,
  };

  await subscriptionLicenseModel.upsertFromSubscription({
    subscription,
    activations: Array.isArray(data.activations) ? data.activations : undefined,
    activation: !Array.isArray(data.activations) && data.activation ? data.activation : undefined,
    event: 'live.verify',
  });

  // Re-resolve so seat-email rules apply to the login email (not only owner).
  const resolved = await resolveLicense({
    email: loginEmail,
    role,
    sessionId,
    uid,
  });
  if (LICENSE_SYSTEM_ID && resolved.record && !belongsToThisSystem(resolved.record)) {
    const err = new Error('License is for a different system.');
    err.status = 403;
    err.code = 'LICENSE_SYSTEM_MISMATCH';
    err.data = resolved.profile;
    throw err;
  }

  return {
    ...resolved,
    raw: json,
  };
}

async function deactivateDeviceSeat({
  email,
  hardwareFingerprint = '',
  systemId = LICENSE_SYSTEM_ID,
} = {}) {
  const ownerEmail = subscriptionLicenseModel.normalizeEmail(email);
  if (!ownerEmail || !hardwareFingerprint) {
    const err = new Error('email and hardwareFingerprint are required');
    err.status = 400;
    throw err;
  }

  const payload = {
    email: ownerEmail,
    hardwareFingerprint,
  };
  if (systemId) payload.systemId = systemId;

  return drewstackRequest('/api/systems/licenses/deactivate', payload);
}

module.exports = {
  getLicenseSystemId,
  belongsToThisSystem,
  hasActivatedSeat,
  hasActivatedSeatForEmail,
  isAwaitingActivation,
  isSubscriptionActiveStatus,
  isClinicLicensed,
  isLicensedForEmail,
  findSeat,
  deviceLimitFor,
  activationsForEmail,
  activationCountForEmail,
  isRecordExpired,
  toLicenseProfile,
  resolveLicense,
  liveVerifyByEmail,
  deactivateDeviceSeat,
  fetchSystemPricingPlans,
  syncRecordFromLivePlan,
  releaseLoginSession: licenseLoginSessionModel.releaseLoginSlot,
  takeOverLoginSession,
  LICENSE_API_BASE,
  logDrewStackConnection,
};
