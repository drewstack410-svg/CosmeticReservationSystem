/**
 * Short unique booking reference for appointments.
 * Format: CRS-YYMMDD-XXXX
 */
function generateBookingNumber(date = new Date()) {
  const d = date instanceof Date && !Number.isNaN(date.getTime()) ? date : new Date();
  const yy = String(d.getFullYear()).slice(-2);
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `CRS-${yy}${mm}${dd}-${rand}`;
}

module.exports = {
  generateBookingNumber,
};
