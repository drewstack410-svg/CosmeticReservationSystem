/**
 * Helpers for detecting when an admin publishes or changes a service promo.
 */

function normalizePromoPrice(value) {
  if (value === '' || value == null) return null;
  const number = Number(value);
  return Number.isFinite(number) && number >= 0 ? number : null;
}

function promoSnapshot(service = {}) {
  return {
    promoType: String(service.promoType || '').trim(),
    promoPrice: normalizePromoPrice(service.promoPrice),
    amount: Number(service.amount) || 0,
    name: String(service.name || '').trim(),
  };
}

function hasActivePromo(service = {}) {
  const snap = promoSnapshot(service);
  const hasLabel = Boolean(snap.promoType);
  const hasSale = snap.promoPrice != null
    && snap.amount > 0
    && snap.promoPrice < snap.amount;
  return hasLabel || hasSale;
}

function promoChanged(before, after) {
  const a = promoSnapshot(before);
  const b = promoSnapshot(after);
  return a.promoType !== b.promoType || a.promoPrice !== b.promoPrice;
}

/** True when clients should be notified about this save. */
function shouldNotifyPromo(before, after) {
  if (!hasActivePromo(after)) return false;
  if (!before) return true;
  return promoChanged(before, after);
}

module.exports = {
  normalizePromoPrice,
  promoSnapshot,
  hasActivePromo,
  promoChanged,
  shouldNotifyPromo,
};
