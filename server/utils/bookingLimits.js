/** Max reserved clients allowed per calendar day clinic-wide. */
const MAX_CLIENTS_PER_DAY = 5;

/** One service per reservation on POS and mobile. */
const MAX_SERVICES_PER_RESERVATION = 1;

function isDayFullyBooked(count) {
  return Number(count) >= MAX_CLIENTS_PER_DAY;
}

function bookedServiceNames(serviceField) {
  return String(serviceField || '')
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean);
}

function assertSingleServicePerReservation(serviceField) {
  const names = bookedServiceNames(serviceField);
  if (names.length !== MAX_SERVICES_PER_RESERVATION) {
    const error = new Error('Select 1 service per reservation.');
    error.statusCode = 400;
    throw error;
  }
}

module.exports = {
  MAX_CLIENTS_PER_DAY,
  MAX_SERVICES_PER_RESERVATION,
  isDayFullyBooked,
  bookedServiceNames,
  assertSingleServicePerReservation,
};
