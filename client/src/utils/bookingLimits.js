/** Max reserved clients allowed per calendar day clinic-wide. */
export const MAX_CLIENTS_PER_DAY = 5;

/** One service per reservation on POS and mobile. */
export const MIN_SERVICES_PER_BOOKING = 1;
export const MAX_SERVICES_PER_BOOKING = 1;

export function servicesPerReservationLabel() {
  if (MIN_SERVICES_PER_BOOKING === MAX_SERVICES_PER_BOOKING) {
    return MAX_SERVICES_PER_BOOKING === 1
      ? '1 service per reservation'
      : `${MAX_SERVICES_PER_BOOKING} services per reservation`;
  }
  return `${MIN_SERVICES_PER_BOOKING}–${MAX_SERVICES_PER_BOOKING} services per reservation`;
}

export function isDayFullyBooked(count) {
  return Number(count) >= MAX_CLIENTS_PER_DAY;
}

export function remainingClientSlots(count) {
  return Math.max(0, MAX_CLIENTS_PER_DAY - (Number(count) || 0));
}
