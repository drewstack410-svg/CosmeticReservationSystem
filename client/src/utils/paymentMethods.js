/** In-clinic payment methods recorded on the Transactions page. */
export const PAYMENT_METHOD_OPTIONS = [
  { value: 'cash', label: 'Cash' },
  { value: 'gcash', label: 'GCash' },
  { value: 'paymaya', label: 'Maya' },
  { value: 'qrph', label: 'QR Ph' },
  { value: 'bpi', label: 'BPI' },
  { value: 'bdo', label: 'BDO' },
  { value: 'card', label: 'Credit / Debit Card' },
  { value: 'other', label: 'Other' },
];

export const PAYMENT_METHOD_VALUES = PAYMENT_METHOD_OPTIONS.map((item) => item.value);

export function paymentMethodLabel(method) {
  const value = String(method || '').trim().toLowerCase();
  if (!value) return '—';
  if (value === 'qr' || value === 'qr_ph' || value === 'online') return 'QR Ph';
  const match = PAYMENT_METHOD_OPTIONS.find((item) => item.value === value);
  return match?.label || method;
}

export function normalizePaymentMethod(method) {
  const value = String(method || '').trim().toLowerCase();
  if (!value) return '';
  if (value === 'maya') return 'paymaya';
  if (value === 'qr' || value === 'qr_ph' || value === 'online') return 'qrph';
  return value;
}
