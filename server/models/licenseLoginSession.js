/**
 * Active POSE web login sessions for DrewStack seat emails.
 * Login slots available for an email = number of DrewStack activations for that email.
 * Collection: licenseLoginSessions
 * Doc id: sessionId (browser-generated)
 *
 * Priority: oldest active sessions keep the slots. A newer login on another
 * browser/device is denied when the limit is full — incumbents are not kicked.
 */

const { db } = require('../config/firestore');

const COLLECTION = 'licenseLoginSessions';
/**
 * Keep slots alive long enough for background tabs (browsers throttle timers).
 * Silent license poll is ~10s while the tab is active.
 */
const SESSION_TTL_MS = 15 * 60 * 1000;

function sessionsCol() {
  return db().collection(COLLECTION);
}

function normalizeEmail(email) {
  return String(email || '').trim().toLowerCase();
}

function normalizeSessionId(sessionId) {
  return String(sessionId || '').trim().slice(0, 128);
}

function sortByCreatedAtAsc(rows) {
  return [...rows].sort((a, b) => {
    const aCreated = Number(a.createdAt || a.lastSeenAt || 0);
    const bCreated = Number(b.createdAt || b.lastSeenAt || 0);
    if (aCreated !== bCreated) return aCreated - bCreated;
    return String(a.id).localeCompare(String(b.id));
  });
}

/**
 * Drop stale sessions (optionally scoped to one email).
 */
async function purgeStaleSessions({ email = '' } = {}) {
  const cutoff = Date.now() - SESSION_TTL_MS;
  let query = sessionsCol().where('lastSeenAt', '<', cutoff);
  const wantEmail = normalizeEmail(email);
  if (wantEmail) {
    query = sessionsCol().where('email', '==', wantEmail).where('lastSeenAt', '<', cutoff);
  }

  const snap = await query.get().catch(async () => {
    // Fallback if composite index missing: filter email in memory.
    if (!wantEmail) return sessionsCol().where('lastSeenAt', '<', cutoff).get();
    const all = await sessionsCol().where('email', '==', wantEmail).get();
    return {
      docs: all.docs.filter((doc) => Number(doc.data()?.lastSeenAt || 0) < cutoff),
    };
  });

  if (!snap.docs.length) return 0;
  const batch = db().batch();
  snap.docs.forEach((doc) => batch.delete(doc.ref));
  await batch.commit();
  return snap.docs.length;
}

async function listActiveForEmail(email) {
  const key = normalizeEmail(email);
  if (!key) return [];
  await purgeStaleSessions({ email: key });
  const snap = await sessionsCol().where('email', '==', key).get();
  const cutoff = Date.now() - SESSION_TTL_MS;
  return snap.docs
    .map((doc) => ({ id: doc.id, ...doc.data() }))
    .filter((row) => Number(row.lastSeenAt || 0) >= cutoff);
}

/**
 * Claim or heartbeat a login slot for this browser session.
 * Existing (oldest) sessions keep their slots; new sessions are denied when full.
 * @returns {{ ok: boolean, reason?: string, activeCount: number, loginSlots: number, sessionId: string }}
 */
async function claimLoginSlot({
  sessionId,
  email,
  uid = '',
  loginSlots = 0,
} = {}) {
  const sid = normalizeSessionId(sessionId);
  const key = normalizeEmail(email);
  const slots = Math.max(0, Number(loginSlots) || 0);

  if (!sid || !key) {
    return {
      ok: false,
      reason: 'missing_session',
      activeCount: 0,
      loginSlots: slots,
      sessionId: sid,
    };
  }

  if (slots <= 0) {
    return {
      ok: false,
      reason: 'no_activations',
      activeCount: 0,
      loginSlots: 0,
      sessionId: sid,
    };
  }

  const active = sortByCreatedAtAsc(await listActiveForEmail(key));
  const existing = active.find((row) => row.id === sid);
  const others = active.filter((row) => row.id !== sid);
  const keepers = active.slice(0, slots);
  const now = Date.now();

  // Already holding a session: renew only if still among the oldest N keepers.
  // Newer excess sessions are evicted so the original device keeps access.
  if (existing) {
    const stillKeeper = keepers.some((row) => row.id === sid);
    if (!stillKeeper) {
      await sessionsCol().doc(sid).delete().catch(() => {});
      return {
        ok: false,
        reason: 'device_limit_full',
        activeCount: keepers.length,
        loginSlots: slots,
        sessionId: sid,
      };
    }

    await sessionsCol().doc(sid).set({
      email: key,
      uid: String(uid || existing.uid || '').trim(),
      lastSeenAt: now,
      createdAt: existing.createdAt || now,
      updatedAt: now,
    }, { merge: true });

    return {
      ok: true,
      activeCount: Math.min(active.length, slots),
      loginSlots: slots,
      sessionId: sid,
    };
  }

  // Brand-new browser session — never kick incumbents; deny this login instead.
  if (others.length >= slots) {
    return {
      ok: false,
      reason: 'device_limit_full',
      activeCount: others.length,
      loginSlots: slots,
      sessionId: sid,
    };
  }

  await sessionsCol().doc(sid).set({
    email: key,
    uid: String(uid || '').trim(),
    lastSeenAt: now,
    createdAt: now,
    updatedAt: now,
  });

  // Re-check after write to close a double-claim race: if we are not among the
  // oldest keepers, drop this new session and report limit full.
  const after = sortByCreatedAtAsc(await listActiveForEmail(key));
  const afterKeepers = after.slice(0, slots);
  if (!afterKeepers.some((row) => row.id === sid)) {
    await sessionsCol().doc(sid).delete().catch(() => {});
    return {
      ok: false,
      reason: 'device_limit_full',
      activeCount: afterKeepers.length,
      loginSlots: slots,
      sessionId: sid,
    };
  }

  return {
    ok: true,
    activeCount: afterKeepers.length,
    loginSlots: slots,
    sessionId: sid,
  };
}

async function releaseLoginSlot(sessionId) {
  const sid = normalizeSessionId(sessionId);
  if (!sid) return false;
  await sessionsCol().doc(sid).delete().catch(() => {});
  return true;
}

/**
 * Drop every active slot for this email except the browser that is taking over.
 * Used when a signed-in user continues here after another session was left behind.
 */
async function releaseOtherLoginSlots({ email, keepSessionId = '' } = {}) {
  const key = normalizeEmail(email);
  const keep = normalizeSessionId(keepSessionId);
  if (!key) return 0;

  const snap = await sessionsCol().where('email', '==', key).get();
  const stale = snap.docs.filter((doc) => doc.id !== keep);
  if (!stale.length) return 0;

  const batch = db().batch();
  stale.forEach((doc) => batch.delete(doc.ref));
  await batch.commit();
  return stale.length;
}

module.exports = {
  SESSION_TTL_MS,
  normalizeEmail,
  claimLoginSlot,
  releaseLoginSlot,
  releaseOtherLoginSlots,
  listActiveForEmail,
  purgeStaleSessions,
};
