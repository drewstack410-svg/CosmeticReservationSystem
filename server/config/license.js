function getLicenseSystemId() {
  return String(process.env.LICENSE_SYSTEM_ID || '').trim();
}

module.exports = {
  getLicenseSystemId,
};
