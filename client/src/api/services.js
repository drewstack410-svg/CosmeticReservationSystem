import {
  SERVICES_MANAGE_URL,
  SERVICES_URL,
  apiRequest,
} from '../config/api';

export async function fetchServices() {
  const json = await apiRequest(SERVICES_URL, { method: 'GET' }, { skipAuth: true });
  return json.data ?? [];
}

export async function fetchServicesForAdmin() {
  const json = await apiRequest(SERVICES_MANAGE_URL, { method: 'GET' });
  return json.data ?? [];
}

export async function createService(payload) {
  const json = await apiRequest(SERVICES_URL, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return json.data;
}

export async function updateService(id, payload) {
  const json = await apiRequest(`${SERVICES_URL}/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
  return json.data;
}

/** Apply one promo to many services (or all active). Optionally notifies clients via FCM. */
export async function bulkApplyServicePromos(payload) {
  const json = await apiRequest(`${SERVICES_URL}/promos/bulk`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
  return json.data;
}

export async function archiveService(id) {
  const json = await apiRequest(`${SERVICES_URL}/${id}/archive`, { method: 'POST' });
  return json.data;
}

export async function unarchiveService(id) {
  const json = await apiRequest(`${SERVICES_URL}/${id}/unarchive`, { method: 'POST' });
  return json.data;
}

export function isServiceArchived(service) {
  return service?.archived === true;
}

export function formatServiceAmount(amount) {
  const value = Number(amount);
  if (!Number.isFinite(value)) return '0.00';
  return value.toLocaleString('en-PH', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

export function formatServiceMoney(amount) {
  return `₱${formatServiceAmount(amount)}`;
}

/**
 * Promo is optional. A promo price below the regular price is the price shown
 * and charged. A promo type is a label such as "Summer sale".
 */
export function getServiceOffer(service) {
  const regularRaw = Number(service?.amount);
  const regularPrice = Number.isFinite(regularRaw) && regularRaw >= 0 ? regularRaw : 0;
  const promoType = String(service?.promoType || '').trim();
  const rawPromo = service?.promoPrice;
  const promoNumber = rawPromo === '' || rawPromo == null ? null : Number(rawPromo);
  const promoPrice = promoNumber != null && Number.isFinite(promoNumber) && promoNumber >= 0
    ? promoNumber
    : null;
  const hasPromoPrice = promoPrice != null && promoPrice < regularPrice;
  return {
    promoType,
    promoPrice: hasPromoPrice ? promoPrice : null,
    regularPrice,
    salePrice: hasPromoPrice ? promoPrice : regularPrice,
    hasPromo: Boolean(promoType) || hasPromoPrice,
  };
}

/** Reservation fee for mobile booking — must be ≤ service price. */
export function getServiceReservationFee(service) {
  const total = getServiceOffer(service).salePrice;
  let fee = Number(service?.reservationFee) || 0;
  if (!Number.isFinite(fee) || fee < 0) fee = 0;
  if (total > 0 && fee > total) fee = total;
  return {
    enabled: fee > 0,
    amount: fee,
    balance: Math.max(0, total - fee),
  };
}

export function formatReservationFee(service) {
  const plan = getServiceReservationFee(service);
  if (!plan.enabled) return '';
  return `Reservation fee ${formatServiceMoney(plan.amount)} (non-refundable)`;
}
