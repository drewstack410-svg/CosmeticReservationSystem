const {
  listPlatforms,
  getPlatformFilePath,
  isPlatformFileAvailable,
  getPlatformRoute,
} = require('../config/downloads');

function sendPlatformFile(req, res, platform) {
  const entry = getPlatformFilePath(platform);

  if (!entry) {
    res.status(404).json({ success: false, error: 'Unknown download platform' });
    return;
  }

  if (!isPlatformFileAvailable(platform)) {
    res.status(404).json({
      success: false,
      error: `${entry.config.label} installer is not available yet`,
    });
    return;
  }

  res.download(entry.filePath, entry.config.downloadName, (err) => {
    if (err && !res.headersSent) {
      console.error(`Download failed (${platform}):`, err.message);
      res.status(500).json({ success: false, error: 'Download failed' });
    }
  });
}

function listDownloads(req, res) {
  const platforms = listPlatforms().map((platform) => {
    const entry = getPlatformFilePath(platform);
    const available = isPlatformFileAvailable(platform);

    return {
      platform,
      label: entry?.config.label || platform,
      filename: available ? entry.config.downloadName : null,
      available,
      url: available ? getPlatformRoute(platform) : null,
    };
  });

  res.json({ success: true, data: platforms });
}

function downloadAndroid(req, res) {
  sendPlatformFile(req, res, 'android');
}

function downloadIos(req, res) {
  sendPlatformFile(req, res, 'ios');
}

function downloadDesktop(req, res) {
  sendPlatformFile(req, res, 'desktop');
}

module.exports = {
  listDownloads,
  downloadAndroid,
  downloadIos,
  downloadDesktop,
};
