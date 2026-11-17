const installationModel = require('../models/installation');

async function getInstallation(req, res) {
  try {
    const installation = await installationModel.getOrCreateInstallation();
    res.json({ success: true, data: installation });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
}

async function patchInstallation(req, res) {
  try {
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const installation = await installationModel.saveInstallation(body, req.userId || null);
    res.json({ success: true, data: installation });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
}

module.exports = {
  getInstallation,
  patchInstallation,
};
