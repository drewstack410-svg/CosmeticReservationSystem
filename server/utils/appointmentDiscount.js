/**
 * Appointment discount helpers (amount or percent).
 */

function roundMoney(value) {
  return Math.round((Number(value) || 0) * 100) / 100;
}

function resolveOriginalTotal(existing = {}) {
  const original = Number(existing.originalTotalAmount);
  if (Number.isFinite(original) && original > 0) return roundMoney(original);
  return roundMoney(existing.totalAmount);
}

/**
 * @param {{ originalTotal: number, discountType: 'amount'|'percent', discountValue: number }} input
 */
function computeDiscount({ originalTotal, discountType, discountValue }) {
  const base = roundMoney(originalTotal);
  const type = String(discountType || '').trim().toLowerCase();
  const value = Number(discountValue);

  if (!Number.isFinite(base) || base < 0) {
    const err = new Error('Invalid appointment total');
    err.status = 400;
    throw err;
  }
  if (type !== 'amount' && type !== 'percent') {
    const err = new Error('Discount type must be amount or percent');
    err.status = 400;
    throw err;
  }
  if (!Number.isFinite(value) || value < 0) {
    const err = new Error('Discount value must be a non-negative number');
    err.status = 400;
    throw err;
  }

  let discountAmount = 0;
  if (type === 'percent') {
    if (value > 100) {
      const err = new Error('Percentage discount cannot exceed 100%');
      err.status = 400;
      throw err;
    }
    discountAmount = roundMoney(base * (value / 100));
  } else {
    discountAmount = roundMoney(value);
    if (discountAmount > base) {
      const err = new Error('Discount amount cannot exceed the original total');
      err.status = 400;
      throw err;
    }
  }

  return {
    originalTotalAmount: base,
    discountType: type,
    discountValue: roundMoney(value),
    discountAmount,
    totalAmount: roundMoney(Math.max(0, base - discountAmount)),
  };
}

module.exports = {
  roundMoney,
  resolveOriginalTotal,
  computeDiscount,
};
