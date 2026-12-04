/**
 * License API — email + seat-email model (Model A for browser / SaaS).
 * @see DEVICE_ACTIVATION_OTHER_SYSTEMS.md
 * @see LICENSE_INTEGRATION.md
 * @see LICENSE_SEAT_EMAILS.md
 * @see LICENSE_QR_INTEGRATION.md
 */

const crypto = require('crypto');
const userModel = require('../models/user');
const subscriptionLicenseModel = require('../models/subscriptionLicense');
const licenseService = require('../services/licenseService');
const { isCapstone } = require('../config/capstone');
const { isLicensingEnabled } = require('../config/license');

async function resolveCaller(req) {
  const fromToken = String(req?.firebaseEmail || req?.user?.email || '').trim();
  const uid = String(req?.firebaseUid || req?.user?.uid || '').trim();
  let profile = null;
  if (uid) {
    profile = await userModel.findByUid(uid);
  }
  const email = fromToken || String(profile?.email || '').trim();
  const role = String(profile?.role || '').trim();
  return { email, role, profile };
}

function getBearerUid(req) {
  return String(req?.firebaseUid || req?.user?.uid || '').trim();
}

function statusPayload(result) {
  return {
    success: true,
    licensed: result.licensed,
    expired: result.expired,
    awaitingActivation: Boolean(result.awaitingActivation),
    notOnSeatList: Boolean(result.notOnSeatList),
    deviceLimitFull: Boolean(result.deviceLimitFull),
    isCapstone: isCapstone(),
    licensingEnabled: isLicensingEnabled(),
    data: result.profile,
    checkedAt: new Date().toISOString(),
  };
}

function capstoneStatusPayload() {
  return statusPayload({
    licensed: true,
    expired: false,
    awaitingActivation: false,
    notOnSeatList: false,
    deviceLimitFull: false,
    profile: { capstone: true },
  });
}

function getSessionIdFromRequest(req) {
  return String(
    req?.query?.sessionId
    || req?.headers['x-license-session-id']
    || req?.body?.sessionId
    || '',
  ).trim();
}

/**
 * GET /api/licenses/status
 */
async function getStatus(req, res) {
  try {
    if (isCapstone() || !isLicensingEnabled()) {
      return res.json(capstoneStatusPayload());
    }

    const { email, role, profile } = await resolveCaller(req);
    const result = await licenseService.resolveLicense({
      email,
      role,
      sessionId: getSessionIdFromRequest(req),
      uid: profile?.uid || getBearerUid(req),
    });
    return res.json(statusPayload(result));
  } catch (err) {
    return res.status(err.status || 500).json({
      success: false,
      message: err.message || 'Failed to resolve license status',
      data: err.data || null,
    });
  }
}

/**
 * POST /api/licenses/refresh
 */
async function refresh(req, res) {
  try {
    if (isCapstone() || !isLicensingEnabled()) {
      return res.json(capstoneStatusPayload());
    }

    const { email, role, profile } = await resolveCaller(req);
    if (!email) {
      return res.status(400).json({
        success: false,
        message: 'Authenticated email is required to refresh license status.',
        data: null,
      });
    }

    const sessionId = getSessionIdFromRequest(req);
    const uid = profile?.uid || getBearerUid(req);
    const wantLive = req?.body?.live !== false;
    if (wantLive) {
      const fingerprint = String(
        req?.body?.hardwareFingerprint
        || req?.body?.macAddress
        || req?.body?.ipAddress
        || '',
      ).trim();
      const desktopName = String(req?.body?.desktopName || req?.body?.laptopName || '').trim();
      const claimDevice = req?.body?.claimDevice === true && Boolean(fingerprint);

      try {
        const live = await licenseService.liveVerifyByEmail({
          email,
          role,
          hardwareFingerprint: claimDevice ? fingerprint : undefined,
          desktopName: claimDevice ? desktopName || undefined : undefined,
          claimDevice,
          sessionId,
          uid,
        });
        return res.json(statusPayload(live));
      } catch (liveErr) {
        const local = await licenseService.resolveLicense({
          email,
          role,
          sessionId,
          uid,
        });
        if (local.profile) {
          return res.json({
            ...statusPayload(local),
            warning: liveErr.message,
          });
        }
        return res.status(liveErr.status || 502).json({
          success: false,
          message: liveErr.message || 'License refresh failed',
          data: liveErr.data || null,
        });
      }
    }

    const local = await licenseService.resolveLicense({
      email,
      role,
      sessionId,
      uid,
    });
    return res.json(statusPayload(local));
  } catch (err) {
    return res.status(err.status || 500).json({
      success: false,
      message: err.message || 'License refresh failed',
      data: err.data || null,
    });
  }
}

/**
 * POST /hooks/drewstack  (also /api/hooks/drewstack)
 */
function drewstackWebhookAuthorized(req) {
  const secret = String(process.env.DREWSTACK_WEBHOOK_SECRET || '').trim();
  if (!secret) return true;
  const provided = String(req.headers['x-drewstack-webhook-secret'] || '').trim();
  const providedBuffer = Buffer.from(provided);
  const secretBuffer = Buffer.from(secret);
  return providedBuffer.length === secretBuffer.length
    && crypto.timingSafeEqual(providedBuffer, secretBuffer);
}

async function handleDrewstackWebhook(req, res) {
  try {
    if (!drewstackWebhookAuthorized(req)) {
      return res.status(401).json({ ok: false, message: 'Invalid webhook secret' });
    }

    const body = req.body || {};
    const event = String(body.event || '').trim().toLowerCase();
    const subscription = body.subscription && typeof body.subscription === 'object'
      ? body.subscription
      : {};
    const ownerEmail = subscriptionLicenseModel.normalizeEmail(subscription.ownerEmail);

    const knownEvents = new Set([
      'subscription.activation',
      'subscription.deactivation',
      'subscription.seat_emails',
      'subscription.updated',
      'subscription.plan',
      'plan.updated',
      'plan.sync',
    ]);
    const eventAllowed = knownEvents.has(event)
      || event.startsWith('subscription.')
      || event.startsWith('plan.');

    if (!eventAllowed || !ownerEmail) {
      return res.status(400).json({
        ok: false,
        message: !ownerEmail ? 'ownerEmail required' : 'Unsupported event',
      });
    }

    const systemId = String(subscription.systemId || '').trim();
    const expected = licenseService.getLicenseSystemId();
    if (expected && systemId && systemId !== expected) {
      return res.json({
        ok: true,
        ignored: true,
        reason: 'system_mismatch',
      });
    }

    const upsertOpts = {
      subscription,
      event: event || 'subscription.updated',
    };
    if (Array.isArray(body.activations)) {
      upsertOpts.activations = body.activations;
    } else if (body.activation && typeof body.activation === 'object') {
      upsertOpts.activation = body.activation;
    }

    let record = await subscriptionLicenseModel.upsertFromSubscription(upsertOpts);
    record = await licenseService.syncRecordFromLivePlan(record) || record;

    return res.json({
      ok: true,
      ownerEmail: record.ownerEmail,
      status: record.status,
      seatEmails: record.seatEmails,
      activationCount: record.activationCount,
      limitations: record.limitations,
    });
  } catch (err) {
    return res.status(err.status || 500).json({
      ok: false,
      message: err.message || 'Webhook failed',
    });
  }
}

/**
 * Optional proxy: free a DrewStack device seat.
 */
async function deactivate(req, res) {
  try {
    const { email: callerEmail, role, profile } = await resolveCaller(req);
    const email = String(req?.body?.email || '').trim() || callerEmail;
    const hardwareFingerprint = String(req?.body?.hardwareFingerprint || '').trim();

    const json = await licenseService.deactivateDeviceSeat({
      email,
      hardwareFingerprint,
      systemId: req?.body?.systemId,
    });

    const local = await licenseService.resolveLicense({
      email,
      role,
      sessionId: getSessionIdFromRequest(req),
      uid: profile?.uid || getBearerUid(req),
    });
    return res.json({
      success: true,
      message: json?.message || 'Device deactivated',
      data: local.profile,
      drewstack: json,
    });
  } catch (err) {
    return res.status(err.status || 500).json({
      success: false,
      message: err.message || 'Deactivate failed',
      data: err.data || null,
    });
  }
}

/**
 * POST /api/licenses/takeover-session — drop other slots for this email and use this browser.
 */
async function takeOverSession(req, res) {
  try {
    const { email, role, profile } = await resolveCaller(req);
    if (!email) {
      return res.status(400).json({
        success: false,
        message: 'Authenticated email is required to use this device.',
        data: null,
      });
    }

    const result = await licenseService.takeOverLoginSession({
      email,
      role,
      sessionId: getSessionIdFromRequest(req),
      uid: profile?.uid || getBearerUid(req),
    });
    return res.json(statusPayload(result));
  } catch (err) {
    return res.status(err.status || 500).json({
      success: false,
      message: err.message || 'Failed to use this device',
      deviceLimitFull: Boolean(err.deviceLimitFull),
      data: err.data || null,
    });
  }
}

/**
 * POST /api/licenses/release-session — free this browser's login slot.
 */
async function releaseSession(req, res) {
  try {
    const sessionId = getSessionIdFromRequest(req);
    await licenseService.releaseLoginSession(sessionId);
    return res.json({ success: true });
  } catch (err) {
    return res.status(err.status || 500).json({
      success: false,
      message: err.message || 'Failed to release license session',
    });
  }
}

/**
 * POST /api/licenses/qr-challenge — mint DrewStack activation QR for this system.
 * @see LICENSE_QR_INTEGRATION.md
 */
async function mintQrChallenge(req, res) {
  try {
    const ttlSeconds = req?.body?.ttlSeconds;
    const systemId = String(req?.body?.systemId || '').trim() || undefined;
    const data = await licenseService.mintLicenseQrChallenge({
      systemId,
      ttlSeconds,
    });
    return res.json({
      success: true,
      data,
    });
  } catch (err) {
    return res.status(err.status || 500).json({
      success: false,
      message: err.message || 'Failed to mint license QR',
      code: err.code || undefined,
      data: err.data || null,
    });
  }
}

module.exports = {
  getStatus,
  refresh,
  handleDrewstackWebhook,
  deactivate,
  releaseSession,
  takeOverSession,
  mintQrChallenge,
};
