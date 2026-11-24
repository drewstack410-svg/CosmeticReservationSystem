const installationModel = require('../models/installation');

function toPublicInstallation(installation) {
  return {
    sessionLastActivity: installation?.sessionLastActivity ?? null,
    sessionExpiresAt: installation?.sessionExpiresAt ?? null,
    updatedAt: installation?.updatedAt || null,
  };
}

async function getInstallation(req, res) {
  try {
    const installation = await installationModel.getOrCreateInstallation();
    res.json({ success: true, data: toPublicInstallation(installation) });
  } catch (err) {
    console.error('getInstallation:', err.message);
    res.status(500).json({ success: false, error: 'Failed to load installation' });
  }
}

async function patchInstallation(req, res) {
  try {
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const patch = {};

    if (body.sessionLastActivity != null) {
      patch.sessionLastActivity = body.sessionLastActivity;
    }
    if (body.sessionExpiresAt != null) {
      patch.sessionExpiresAt = body.sessionExpiresAt;
    }

    if (body.licenseCode != null) {
      const current = await installationModel.getOrCreateInstallation();
      if (!current.licenseCode) {
        patch.licenseCode = body.licenseCode;
      }
    }

    const installation = await installationModel.saveInstallation(patch, null);
    res.json({ success: true, data: toPublicInstallation(installation) });
  } catch (err) {
    console.error('patchInstallation:', err.message);
    res.status(500).json({ success: false, error: 'Failed to save installation' });
  }
}

module.exports = {
  getInstallation,
  patchInstallation,
};
