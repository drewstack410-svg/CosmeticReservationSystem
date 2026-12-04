/**
 * Public server config loaded at boot (health endpoint).
 * Capstone and license system id live on the server, not in client env.
 */

let isCapstone = false;
let licensingEnabled = true;
let licenseSystemId = '';

export function applyServerPublicConfig(config = {}) {
  isCapstone = Boolean(config.isCapstone);
  licensingEnabled = config.licensingEnabled !== false;
  licenseSystemId = String(config.licenseSystemId || '').trim();
}

export function getIsCapstone() {
  return isCapstone;
}

export function getLicensingEnabled() {
  return licensingEnabled;
}

export function getLicenseSystemId() {
  return licenseSystemId;
}
