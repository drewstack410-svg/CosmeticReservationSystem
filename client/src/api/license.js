/**
 * Client license helpers — email + webhook + QR activation (no license codes).
 * Browser / SaaS uses Model A: seat email match. Do not claim DrewStack devices.
 * @see HOW_TO_INTEGRATE_LICENSE_OTHER_SYSTEMS.md
 * @see LICENSE_QR_INTEGRATION.md
 */

import {
  LICENSE_REFRESH_URL,
  LICENSE_STATUS_URL,
  LICENSE_RELEASE_SESSION_URL,
  LICENSE_TAKEOVER_SESSION_URL,
  LICENSE_QR_CHALLENGE_URL,
} from '../config/licenseApi';
import { getLicenseSystemId } from '../config/serverPublicConfig';
import { getLicensePollSignal, getLicenseSessionId } from '../utils/licenseSession';

export { getLicenseSystemId };

export function normalizeEmail(value) {
  return String(value || '').trim().toLowerCase();
}

/**
 * @param {object | undefined} subscription
 * @param {string} seatEmail
 */
export function getSeatDeviceUsage(subscription, seatEmail) {
  const email = normalizeEmail(seatEmail);
  const used = getSeatActivationCount(
    Array.isArray(subscription?.seatEmails)
      ? subscription.seatEmails.find((entry) => getSeatEmail(entry) === email) || { email }
      : { email },
    subscription,
  );
  const seat = Array.isArray(subscription?.seatEmails)
    ? subscription.seatEmails.find((entry) => getSeatEmail(entry) === email)
    : null;
  const limit = getSeatDeviceLimit(seat || { email, deviceLimit: subscription?.userLimit || 1 });
  return { used, limit };
}

export function reasonMessage(reason) {
  switch (reason) {
    case 'not_on_seat_list':
      return 'Your account email is not on the license seat list.';
    case 'subscription_inactive':
      return 'The subscription for this system is inactive.';
    case 'not_licensed':
      return 'This account is not licensed for this system.';
    case 'device_limit_full':
      return 'Device limit is full for this email. All activated device login slots are in use.';
    case 'awaiting_activation':
      return 'No device is activated for this email. Scan the license QR with the DrewStack app.';
    default:
      return 'Licensing could not be verified for this account.';
  }
}
export function assertLicenseBelongsToThisSystem(data) {
  const expected = getLicenseSystemId();
  if (!expected) {
    return data;
  }

  const actual = String(data?.systemId || '').trim();
  if (!actual) {
    const error = new Error('License response is missing a systemId');
    error.data = data;
    error.code = 'LICENSE_SYSTEM_MISSING';
    throw error;
  }

  if (actual !== expected) {
    const error = new Error('License is for a different system.');
    error.data = data;
    error.code = 'LICENSE_SYSTEM_MISMATCH';
    throw error;
  }

  return data;
}

/**
 * @param {object | undefined} data
 */
export function doesLicenseBelongToThisSystem(data) {
  const expected = getLicenseSystemId();
  if (!expected) return true;
  const actual = String(data?.systemId || '').trim();
  return Boolean(actual) && actual === expected;
}

async function licenseRequest(url, {
  token,
  method = 'GET',
  body,
  signal,
  keepalive = false,
} = {}) {
  const sessionId = getLicenseSessionId();
  const res = await fetch(url, {
    method,
    cache: 'no-store',
    keepalive,
    signal,
    headers: {
      'Content-Type': 'application/json',
      'X-License-Session-Id': sessionId,
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body
      ? JSON.stringify({
        ...body,
        sessionId: body.sessionId || sessionId,
      })
      : undefined,
  });

  let json = {};
  try {
    json = await res.json();
  } catch {
    json = {};
  }

  if (!res.ok || json.success === false) {
    const error = new Error(json.message || json.error || `License request failed (${res.status})`);
    error.data = json.data;
    error.status = res.status;
    error.licensed = json.licensed;
    error.expired = json.expired;
    error.deviceLimitFull = json.deviceLimitFull;
    throw error;
  }

  return json;
}

/**
 * @param {object | undefined} data
 */
export function hasLicenseActivation(data) {
  if (!data) return false;
  if (data.hasActivation === true) return true;
  const count = Number(data.activationCount ?? data.registeredCount);
  if (Number.isFinite(count) && count > 0) return true;
  if (Array.isArray(data.activations) && data.activations.length > 0) return true;
  return false;
}

/**
 * True when the login email is on the subscription seat list (or legacy owner).
 * @param {object | undefined} data
 */
export function isOnLicenseSeatList(data) {
  if (!data) return false;
  if (data.matchedSeatEmail) return true;
  if (data.matchedByEmail === true && data.notOnSeatList !== true) return true;
  return false;
}

/**
 * @param {object | undefined} data
 */
export function isLicenseDataValid(data) {
  if (!data) return false;
  if (data.valid === false) return false;
  const status = String(data.subscriptionStatus || '').toLowerCase();
  if (status && status !== 'active') return false;
  if (!doesLicenseBelongToThisSystem(data)) return false;
  if (data.notOnSeatList === true) return false;
  // Staff-only: subscription active but no DrewStack device. Patients stay valid.
  if (data.awaitingActivation === true) return false;
  return data.valid === true;
}

/**
 * Subscription active but no DrewStack device activation yet (informational).
 * @param {object | undefined} data
 */
export function isAwaitingLicenseActivation(data) {
  if (!data) return false;
  if (data.awaitingActivation === true) return true;
  const status = String(data.subscriptionStatus || '').toLowerCase();
  if (status !== 'active') return false;
  if (!doesLicenseBelongToThisSystem(data)) return false;
  return !hasLicenseActivation(data);
}

/**
 * @param {object | undefined} data
 */
export function isDeviceRegisteredForLicense(data) {
  return isLicenseDataValid(data);
}

export function getLicenseSeatEmails(data) {
  return Array.isArray(data?.seatEmails) ? data.seatEmails : [];
}

export function getSeatEmail(entry) {
  return String(typeof entry === 'string' ? entry : entry?.email || '').trim().toLowerCase();
}

export function getSeatDeviceLimit(entry) {
  if (typeof entry === 'string') return 1;
  return Math.max(1, Number(entry?.deviceLimit) || 1);
}

export function getSeatActivationCount(entry, data) {
  if (entry && typeof entry === 'object' && Number.isFinite(Number(entry.activationCount))) {
    return Number(entry.activationCount);
  }
  const email = getSeatEmail(entry);
  if (!email) return 0;
  return (Array.isArray(data?.activations) ? data.activations : []).filter(
    (item) => String(item?.email || '').trim().toLowerCase() === email,
  ).length;
}

/**
 * @param {object | undefined} data
 */
export function getLicenseLimitations(data) {
  return data?.planDetails?.limitations ?? [];
}

/**
 * @param {object | undefined} data
 * @param {string} name
 */
export function getLicenseLimitation(data, name) {
  const normalizedName = String(name || '').trim().toLowerCase();
  return getLicenseLimitations(data).find(
    (item) => String(item?.name || '').trim().toLowerCase() === normalizedName,
  ) ?? null;
}

/**
 * Boolean plan feature. Missing limitation → enabled (fail open).
 * @param {object | undefined} data
 * @param {string} name
 */
export function isPlanFeatureEnabled(data, name) {
  const limitation = getLicenseLimitation(data, name);
  if (!limitation || limitation.value === undefined || limitation.value === null) {
    return true;
  }

  const { value, dataType } = limitation;
  if (dataType === 'boolean' || typeof value === 'boolean') {
    return value === true || value === 'true';
  }
  if (typeof value === 'string') {
    const key = value.trim().toLowerCase();
    if (key === 'true' || key === 'yes' || key === '1') return true;
    if (key === 'false' || key === 'no' || key === '0') return false;
  }
  if (typeof value === 'number') {
    return value !== 0;
  }

  return true;
}

/**
 * Numeric plan limit. Missing / invalid → null (unlimited).
 * @param {object | undefined} data
 * @param {string} name
 * @returns {number | null}
 */
export function getPlanFeatureLimit(data, name) {
  const limitation = getLicenseLimitation(data, name);
  if (!limitation || limitation.value === undefined || limitation.value === null || limitation.value === '') {
    return null;
  }
  const n = Number(limitation.value);
  if (!Number.isFinite(n) || n < 0) return null;
  return Math.floor(n);
}

/**
 * @param {object | undefined} data
 */
export function isLandingPageEnabled(data) {
  return isPlanFeatureEnabled(data, 'Landing Page');
}

export function isDownloadAppEnabled(data) {
  return isPlanFeatureEnabled(data, 'Download App');
}

export function isThemeSettingsEnabled(data) {
  return isPlanFeatureEnabled(data, 'Theme Settings');
}

export function isAccessRightsEnabled(data) {
  return isPlanFeatureEnabled(data, 'Access Rights');
}

export function isLegalityEnabled(data) {
  return isPlanFeatureEnabled(data, 'Legality');
}

export function isLicensingUiEnabled(data) {
  return isPlanFeatureEnabled(data, 'Licensing UI');
}

export function isCustomerChatEnabled(data) {
  return isPlanFeatureEnabled(data, 'Customer Chat');
}

export function getStaffAccountsLimit(data) {
  return getPlanFeatureLimit(data, 'Staff Accounts');
}

export function getProductLimit(data) {
  return getPlanFeatureLimit(data, 'Product Limit');
}

export function getStorageMbLimit(data) {
  return getPlanFeatureLimit(data, 'Storage MB');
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

function getBillingCycle(data) {
  return data?.billingCycle || data?.planDetails?.billingCycle;
}

/**
 * Current period end.
 * Renewals keep subscribedAt and restart from activatedAt.
 * @param {object | undefined} data
 * @returns {Date | null}
 */
export function getLicenseExpirationDate(data) {
  if (!data) return null;
  const cycle = getBillingCycle(data);
  const activatedAt = parseLicenseDate(data.activatedAt);
  const explicitEnd = parseLicenseDate(data.expiresAt);
  if (explicitEnd && (!activatedAt || explicitEnd.getTime() > activatedAt.getTime())) {
    return explicitEnd;
  }
  if (activatedAt) return addBillingPeriod(activatedAt, cycle);

  const status = String(data.subscriptionStatus || data.status || '').toLowerCase();
  const subscribedAt = parseLicenseDate(data.subscribedAt);
  const subscribedEnd = subscribedAt ? addBillingPeriod(subscribedAt, cycle) : null;
  if (status === 'expired') {
    return parseLicenseDate(data.expiredAt) || subscribedEnd;
  }
  if (subscribedEnd && subscribedEnd.getTime() >= Date.now()) return subscribedEnd;
  return null;
}

/**
 * @param {object | undefined} data
 */
export function isLicenseExpired(data) {
  if (!data) return false;
  if (isAwaitingLicenseActivation(data)) return false;

  const status = String(data.subscriptionStatus || '').toLowerCase();
  if (status === 'expired') return true;
  if (status && status !== 'active') return true;

  const expiration = getLicenseExpirationDate(data);
  if (expiration) return expiration.getTime() < Date.now();
  return false;
}

export function formatLicenseExpiredOn(data) {
  return formatLicenseExpiration(data);
}

export function formatLicenseExpiration(data) {
  const date = getLicenseExpirationDate(data);
  if (!date) return null;

  return date.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export function getLicenseExpirationSublabel(data) {
  const date = getLicenseExpirationDate(data);
  if (!date) return null;

  const diffDays = Math.ceil((date.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
  if (diffDays < 0) return 'expired';
  if (diffDays === 0) return 'expires today';
  if (diffDays === 1) return '1 day left';
  return `${diffDays} days left`;
}

export function getSubscriptionPlatforms(data) {
  return (
    data?.subscriptionPlatforms
    ?? data?.planDetails?.subscriptionPlatforms
    ?? data?.platforms
    ?? data?.planDetails?.platforms
    ?? []
  );
}

export function getAvailableSubscriptionPlatforms(data) {
  return getSubscriptionPlatforms(data).filter(
    (platform) => typeof platform?.url === 'string' && platform.url.trim(),
  );
}

export function hasDownloadPage(data) {
  return getAvailableSubscriptionPlatforms(data).length > 0;
}

export function getSubscriptionPlatformUrl(data, name) {
  const normalizedName = String(name || '').trim().toLowerCase();
  const platform = getSubscriptionPlatforms(data).find(
    (item) => String(item?.name || '').trim().toLowerCase() === normalizedName,
  );
  return typeof platform?.url === 'string' ? platform.url.trim() : '';
}

export function getLicensePlatforms(data) {
  return getSubscriptionPlatforms(data);
}

export function formatLimitationValue(limitation) {
  if (!limitation || limitation.value === undefined || limitation.value === null) {
    return '';
  }

  const { value, dataType } = limitation;
  if (dataType === 'boolean' || typeof value === 'boolean') {
    return value === true || value === 'true' ? 'Yes' : 'No';
  }

  return String(value);
}

/**
 * Fetch license status from local webhook store (and optional auth email match).
 * @param {{ token?: string }} [opts]
 */
export async function fetchLicenseStatus({ token } = {}) {
  const sessionId = getLicenseSessionId();
  const url = `${LICENSE_STATUS_URL}?sessionId=${encodeURIComponent(sessionId)}`;
  const json = await licenseRequest(url, {
    token,
    method: 'GET',
    signal: getLicensePollSignal(),
  });
  const data = json.data || null;
  if (data) {
    try {
      assertLicenseBelongsToThisSystem(data);
    } catch (err) {
      return {
        licensed: false,
        expired: false,
        data: null,
        error: err,
      };
    }
  }
  return {
    licensed: Boolean(json.licensed),
    expired: Boolean(json.expired),
    awaitingActivation: Boolean(json.awaitingActivation),
    notOnSeatList: Boolean(json.notOnSeatList),
    deviceLimitFull: Boolean(json.deviceLimitFull || data?.deviceLimitFull),
    data,
    checkedAt: json.checkedAt || new Date().toISOString(),
  };
}

/**
 * Refresh local webhook snapshot for the signed-in email.
 * Model A does not send hardware fingerprints or claim DrewStack device seats.
 * @param {{ token: string, live?: boolean }} opts
 */
export async function refreshLicenseStatus({ token, live = true } = {}) {
  if (!token) {
    throw new Error('Authentication is required to refresh license status');
  }

  const json = await licenseRequest(LICENSE_REFRESH_URL, {
    token,
    method: 'POST',
    signal: getLicensePollSignal(),
    body: {
      live,
      claimDevice: false,
    },
  });

  const data = json.data || null;
  if (data) {
    assertLicenseBelongsToThisSystem(data);
  }

  return {
    licensed: Boolean(json.licensed),
    expired: Boolean(json.expired),
    awaitingActivation: Boolean(json.awaitingActivation),
    notOnSeatList: Boolean(json.notOnSeatList),
    deviceLimitFull: Boolean(json.deviceLimitFull || data?.deviceLimitFull),
    data,
    warning: json.warning || '',
    checkedAt: json.checkedAt || new Date().toISOString(),
  };
}

/**
 * Free this browser's login slot (call on sign-out).
 * @param {{ token?: string }} [opts]
 */
export async function releaseLicenseSession({ token } = {}) {
  const sessionId = getLicenseSessionId();
  try {
    await licenseRequest(LICENSE_RELEASE_SESSION_URL, {
      token,
      method: 'POST',
      keepalive: true,
      body: { sessionId },
    });
  } catch {
    // Best-effort — the same browser session id can reclaim the slot on the next sign-in.
  }
}

/**
 * Free other login slots for this email and claim this browser.
 * @param {{ token: string }} opts
 */
export async function takeOverLicenseSession({ token } = {}) {
  if (!token) {
    throw new Error('Sign in before continuing on this device.');
  }

  const json = await licenseRequest(LICENSE_TAKEOVER_SESSION_URL, {
    token,
    method: 'POST',
    body: {},
  });

  const data = json.data || null;
  if (data) {
    assertLicenseBelongsToThisSystem(data);
  }

  return {
    licensed: Boolean(json.licensed),
    expired: Boolean(json.expired),
    awaitingActivation: Boolean(json.awaitingActivation),
    notOnSeatList: Boolean(json.notOnSeatList),
    deviceLimitFull: Boolean(json.deviceLimitFull || data?.deviceLimitFull),
    data,
    checkedAt: json.checkedAt || new Date().toISOString(),
  };
}

/**
 * Mint a DrewStack device-activation QR (server keeps licenseQrSecret).
 * @see LICENSE_QR_INTEGRATION.md
 * @param {{ token: string, ttlSeconds?: number, systemId?: string }} opts
 */
export async function fetchLicenseQrChallenge({ token, ttlSeconds = 300, systemId } = {}) {
  if (!token) {
    throw new Error('Authentication is required to mint a license QR');
  }

  const json = await licenseRequest(LICENSE_QR_CHALLENGE_URL, {
    token,
    method: 'POST',
    body: {
      ttlSeconds,
      ...(systemId ? { systemId } : {}),
    },
  });

  const data = json.data || null;
  if (!data?.qrPayload) {
    throw new Error(json.message || 'License QR response missing qrPayload');
  }

  return data;
}

/**
 * Build a displayable QR image URL for a DrewStack deep-link payload.
 * @param {string} qrPayload
 * @param {number} [size=280]
 */
export function licenseQrImageUrl(qrPayload, size = 280) {
  const payload = String(qrPayload || '').trim();
  if (!payload) return '';
  const dim = Math.max(120, Math.min(Number(size) || 280, 512));
  return `https://api.qrserver.com/v1/create-qr-code/?size=${dim}x${dim}&data=${encodeURIComponent(payload)}`;
}
