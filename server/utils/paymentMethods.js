const PAYMENT_METHOD_OPTIONS = [
  { value: 'cash', label: 'Cash' },
  { value: 'gcash', label: 'GCash' },
  { value: 'paymaya', label: 'Maya' },
  { value: 'qrph', label: 'QR Ph' },
  { value: 'bpi', label: 'BPI' },
  { value: 'bdo', label: 'BDO' },
  { value: 'card', label: 'Credit / Debit Card' },
  { value: 'other', label: 'Other' },
];

const ALLOWED = new Set(PAYMENT_METHOD_OPTIONS.map((item) => item.value));

function normalizePaymentMethod(method) {
  const value = String(method || '').trim().toLowerCase();
  if (!value) return '';
  if (value === 'maya') return 'paymaya';
  if (value === 'qr' || value === 'qr_ph' || value === 'online') return 'qrph';
  return value;
}

function isAllowedPaymentMethod(method) {
  const normalized = normalizePaymentMethod(method);
  return Boolean(normalized) && ALLOWED.has(normalized);
}

module.exports = {
  PAYMENT_METHOD_OPTIONS,
  normalizePaymentMethod,
  isAllowedPaymentMethod,
};
