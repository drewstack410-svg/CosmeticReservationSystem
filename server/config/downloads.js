const path = require('path');
const fs = require('fs');

const DOWNLOADS_DIR = path.join(__dirname, '..', 'downloads');
const CLIENT_PUBLIC_DIR = path.join(__dirname, '..', '..', 'client', 'public');

/** @type {Record<string, { filename: string, downloadName: string, label: string, absolutePath?: string }>} */
const PLATFORM_FILES = {
  android: {
    filename: 'app-release.apk',
    downloadName: 'app-release.apk',
    label: 'Android',
    absolutePath: path.join(CLIENT_PUBLIC_DIR, 'app-release.apk'),
  },
  ios: {
    filename: 'ds-laundrymanagementsystem.ipa',
    downloadName: 'ds-laundrymanagementsystem.ipa',
    label: 'iOS',
  },
  desktop: {
    filename: 'ds-laundrymanagementsystem.exe',
    downloadName: 'ds-laundrymanagementsystem.exe',
    label: 'Desktop',
  },
};

const PLATFORM_ROUTES = {
  android: '/api/downloads/android',
  ios: '/api/downloads/ios',
  desktop: '/api/downloads/desktop',
};

function resolvePlatformConfig(platform) {
  return PLATFORM_FILES[platform] || null;
}

function listPlatforms() {
  return Object.keys(PLATFORM_FILES);
}

function getPlatformFilePath(platform) {
  const config = resolvePlatformConfig(platform);
  if (!config) return null;

  const filePath = config.absolutePath
    ? path.resolve(config.absolutePath)
    : path.resolve(DOWNLOADS_DIR, config.filename);

  if (!config.absolutePath) {
    const resolvedDir = path.resolve(DOWNLOADS_DIR);
    if (!filePath.startsWith(resolvedDir)) {
      return null;
    }
  }

  return { config, filePath };
}

function isPlatformFileAvailable(platform) {
  const entry = getPlatformFilePath(platform);
  if (!entry) return false;
  return fs.existsSync(entry.filePath);
}

function getPlatformRoute(platform) {
  return PLATFORM_ROUTES[platform] || null;
}

module.exports = {
  DOWNLOADS_DIR,
  listPlatforms,
  resolvePlatformConfig,
  getPlatformFilePath,
  isPlatformFileAvailable,
  getPlatformRoute,
};
