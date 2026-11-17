export const SESSION_EVENTS = {
  EXPIRED: 'labamove:session-expired',
  ACTIVITY: 'labamove:session-activity',
};

let lastActivity = Date.now();
let sessionExpiresAt = null;
let sessionSyncTimer = null;

export function getSessionIdleMs() {
  const minutes = Number(import.meta.env.VITE_SESSION_IDLE_MINUTES);
  if (Number.isFinite(minutes) && minutes > 0) {
    return minutes * 60 * 1000;
  }
  return 30 * 60 * 1000;
}

export function readLastActivity() {
  return lastActivity;
}

export function touchSessionActivity() {
  const now = Date.now();
  lastActivity = now;
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(SESSION_EVENTS.ACTIVITY, { detail: { at: now } }));
  }
  return now;
}

export function clearSessionStorage() {
  lastActivity = Date.now();
  sessionExpiresAt = null;
  if (sessionSyncTimer) {
    clearTimeout(sessionSyncTimer);
    sessionSyncTimer = null;
  }
}

export function persistSessionToken(_token, expiresAt) {
  sessionExpiresAt = expiresAt || null;
  touchSessionActivity();
  scheduleSessionSync();
}

export function getSessionExpiresAt() {
  return sessionExpiresAt;
}

function scheduleSessionSync() {
  if (sessionSyncTimer) return;

  sessionSyncTimer = setTimeout(async () => {
    sessionSyncTimer = null;
    try {
      const { updateInstallation } = await import('../api/installation');
      await updateInstallation({
        sessionLastActivity: lastActivity,
        sessionExpiresAt: sessionExpiresAt || null,
      });
    } catch {
      // Non-blocking; session idle still works in memory.
    }
  }, 2000);
}

export function decodeTokenExpiry(token) {
  if (!token) return null;
  try {
    const payload = token.split('.')[1];
    if (!payload) return null;
    const decoded = JSON.parse(atob(payload.replace(/-/g, '+').replace(/_/g, '/')));
    return decoded.exp ? decoded.exp * 1000 : null;
  } catch {
    return null;
  }
}

export function dispatchSessionExpired() {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(SESSION_EVENTS.EXPIRED));
  }
}

export async function hydrateSessionFromDatabase() {
  try {
    const { fetchInstallation } = await import('../api/installation');
    const installation = await fetchInstallation();
    if (Number.isFinite(installation?.sessionLastActivity)) {
      lastActivity = installation.sessionLastActivity;
    }
    if (Number.isFinite(installation?.sessionExpiresAt)) {
      sessionExpiresAt = installation.sessionExpiresAt;
    }
  } catch {
    // Keep in-memory defaults.
  }
}
