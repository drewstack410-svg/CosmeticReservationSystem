const LICENSE_SESSION_KEY = 'pose:license-session-id';
const SIGNING_OUT_KEY = 'pose:license-signing-out';
const SIGNING_OUT_MAX_MS = 30 * 1000;

let pollsPaused = false;
let signedOutHold = false;
let pollAbort = typeof AbortController !== 'undefined' ? new AbortController() : null;

function readSigningOutAt() {
  try {
    const raw = window.localStorage.getItem(SIGNING_OUT_KEY);
    if (!raw) return 0;
    const at = Number(raw);
    if (!Number.isFinite(at) || Date.now() - at > SIGNING_OUT_MAX_MS) {
      window.localStorage.removeItem(SIGNING_OUT_KEY);
      return 0;
    }
    return at;
  } catch {
    return 0;
  }
}

function createSessionId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `ls-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

/**
 * Stable per-browser login slot id (survives reloads in the same tab/browser profile).
 */
export function getLicenseSessionId() {
  try {
    const existing = String(window.localStorage.getItem(LICENSE_SESSION_KEY) || '').trim();
    if (existing) return existing;
    const next = createSessionId();
    window.localStorage.setItem(LICENSE_SESSION_KEY, next);
    return next;
  } catch {
    return createSessionId();
  }
}

export function clearLicenseSessionId() {
  try {
    window.localStorage.removeItem(LICENSE_SESSION_KEY);
  } catch {
    // ignore
  }
}

/**
 * Stop license heartbeats before sign-out so a poll cannot recreate the slot
 * after it is released. The browser session id itself stays put: the next
 * sign-in on this browser reclaims the same slot instead of counting as a new device.
 */
export function pauseLicenseSessionClaims() {
  pollsPaused = true;
  try {
    window.localStorage.setItem(SIGNING_OUT_KEY, String(Date.now()));
  } catch {
    // ignore
  }
  if (pollAbort) {
    pollAbort.abort();
    pollAbort = new AbortController();
  }
}

export function resumeLicenseSessionClaims() {
  pollsPaused = false;
  signedOutHold = false;
  try {
    window.localStorage.removeItem(SIGNING_OUT_KEY);
  } catch {
    // ignore
  }
}

/**
 * After the slot is released, ignore leftover signed-in polls until the next login.
 * Public license checks still run; they do not claim a login slot.
 */
export function holdLicenseClaimsUntilNextLogin() {
  pollsPaused = false;
  signedOutHold = true;
  try {
    window.localStorage.setItem(SIGNING_OUT_KEY, String(Date.now()));
  } catch {
    // ignore
  }
}

export function areLicenseSessionClaimsPaused() {
  return pollsPaused;
}

export function shouldDropAuthedLicenseClaim() {
  if (signedOutHold) return true;
  return readSigningOutAt() > 0;
}

export function getLicensePollSignal() {
  return pollAbort ? pollAbort.signal : undefined;
}
