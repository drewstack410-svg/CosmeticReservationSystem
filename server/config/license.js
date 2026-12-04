function parseFlag(value, defaultValue) {
  const normalized = String(value ?? '').trim().toLowerCase();
  if (!normalized) return defaultValue;
  if (normalized === 'true' || normalized === '1' || normalized === 'yes' || normalized === 'on') {
    return true;
  }
  if (normalized === 'false' || normalized === '0' || normalized === 'no' || normalized === 'off') {
    return false;
  }
  return defaultValue;
}

function getLicenseSystemId() {
  return String(process.env.LICENSE_SYSTEM_ID || '').trim();
}

/** DrewStack checks stay on unless LICENSE_ENABLED is explicitly turned off. */
function isLicensingEnabled() {
  return parseFlag(process.env.LICENSE_ENABLED, true);
}

module.exports = {
  getLicenseSystemId,
  isLicensingEnabled,
};
