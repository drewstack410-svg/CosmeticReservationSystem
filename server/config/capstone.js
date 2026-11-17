/**
 * Capstone demo mode — set IS_CAPSTONE=true in the server environment.
 * Skips DrewStack license enforcement and hides Theme / Access / Licensing UI.
 */
function parseFlag(value) {
  const normalized = String(value || '').trim().toLowerCase();
  return normalized === 'true' || normalized === '1' || normalized === 'yes';
}

function isCapstone() {
  return parseFlag(process.env.IS_CAPSTONE);
}

module.exports = {
  isCapstone,
};
