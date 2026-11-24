const crypto = require('crypto');
const { getFirestore } = require('firebase-admin/firestore');
const { getFirebaseAdmin } = require('../config/firebaseAdmin');
const rateLimit = require('express-rate-limit');

const COLLECTION = 'rateLimits';

function limitResponse(message) {
  return {
    success: false,
    error: message,
  };
}

/**
 * Shared counter so every server behind the load balancer enforces the same limit.
 * One document per caller and limiter, reused when the window resets.
 */
class FirestoreRateLimitStore {
  constructor(namespace) {
    this.namespace = namespace;
    this.prefix = `${namespace}:`;
    this.localKeys = false;
    this.windowMs = 60 * 1000;
  }

  init(options) {
    this.windowMs = options.windowMs;
  }

  collection() {
    getFirebaseAdmin();
    return getFirestore().collection(COLLECTION);
  }

  documentId(key) {
    return crypto
      .createHash('sha256')
      .update(`${this.namespace}:${key}`)
      .digest('hex');
  }

  async increment(key) {
    const ref = this.collection().doc(this.documentId(key));
    const now = Date.now();
    const windowMs = this.windowMs;

    return getFirestore().runTransaction(async (transaction) => {
      const snap = await transaction.get(ref);
      let count = 0;
      let windowStart = now;

      if (snap.exists) {
        const data = snap.data() || {};
        const started = Number(data.windowStart) || 0;
        if (now - started < windowMs) {
          count = Number(data.count) || 0;
          windowStart = started;
        }
      }

      count += 1;
      transaction.set(ref, {
        count,
        windowStart,
        updatedAt: now,
      });

      return {
        totalHits: count,
        resetTime: new Date(windowStart + windowMs),
      };
    });
  }

  async decrement(key) {
    const ref = this.collection().doc(this.documentId(key));
    await getFirestore().runTransaction(async (transaction) => {
      const snap = await transaction.get(ref);
      if (!snap.exists) return;
      const count = Math.max(0, (Number(snap.data()?.count) || 0) - 1);
      transaction.set(ref, { count, updatedAt: Date.now() }, { merge: true });
    });
  }

  async resetKey(key) {
    await this.collection().doc(this.documentId(key)).delete();
  }
}

function createLimiter({ namespace, windowMs, limit, message }) {
  return rateLimit({
    windowMs,
    limit,
    standardHeaders: true,
    legacyHeaders: false,
    passOnStoreError: true,
    store: new FirestoreRateLimitStore(namespace),
    message: limitResponse(message),
    handler: (req, res, next, options) => {
      res.status(options.statusCode).json(options.message);
    },
  });
}

const apiLimiter = createLimiter({
  namespace: 'api',
  windowMs: 60 * 1000,
  limit: Number(process.env.RATE_LIMIT_API_PER_MINUTE) || 300,
  message: 'Too many requests. Please wait a moment and try again.',
});

const authLimiter = createLimiter({
  namespace: 'auth',
  windowMs: 10 * 60 * 1000,
  limit: Number(process.env.RATE_LIMIT_AUTH_PER_10_MIN) || 20,
  message: 'Too many sign-in attempts. Please wait a few minutes and try again.',
});

function skipApiLimit(req) {
  if (req.path === '/' || req.path === '/health') return true;
  if (req.path === '/api/payments/webhook') return true;
  if (req.path === '/hooks/drewstack' || req.path === '/api/hooks/drewstack') return true;
  return false;
}

function apiRateLimit(req, res, next) {
  if (skipApiLimit(req)) return next();
  return apiLimiter(req, res, next);
}

module.exports = {
  apiRateLimit,
  authLimiter,
};
