import { fetchInstallation, updateInstallation } from '../api/installation';
import { resolveClientDevice } from '../api/devices';

const LEGACY_LICENSE_KEYS = [
  'labamove_license_code',
  'drewstack_license_code',
];

const LEGACY_DEVICE_MAC_KEYS = [
  'labamove_device_mac',
  'labamove_mac_address',
  'drewstack_device_mac',
];

const LEGACY_DEVICE_NAME_KEYS = [
  'labamove_device_name',
  'drewstack_device_name',
];

const LEGACY_DEVICE_ID_KEYS = [
  'labamove_device_id',
  'labamove-device_id',
  'drewstack_device_id',
  'drewstack_client_device_id',
];

const LEGACY_SESSION_ACTIVITY_KEYS = [
  'labamove_session_last_activity',
  'drewstack_session_last_activity',
];

const LEGACY_SESSION_EXPIRES_KEYS = [
  'labamove_session_expires_at',
  'drewstack_session_expires_at',
];

const LEGACY_AUTH_TOKEN_KEYS = ['authToken'];

const DST_V1_KEYS = ['__dst_v1', 'dst_v1'];

const DST_V1_FIELDS = {
  LICENSE_CODE: 'lc',
  DEVICE_MAC: 'dm',
  DEVICE_NAME: 'dn',
  SESSION_LAST_ACTIVITY: 'sla',
  SESSION_EXPIRES_AT: 'sex',
};

const DST_V1_ENCODED_FIELDS = new Set([
  DST_V1_FIELDS.LICENSE_CODE,
]);

function decodeDstV1Value(field, value) {
  if (value == null || value === '') return '';
  const raw = String(value);
  if (!DST_V1_ENCODED_FIELDS.has(field)) return raw;
  try {
    return atob(raw);
  } catch {
    return raw;
  }
}

function readDstV1Blob() {
  const raw = DST_V1_KEYS.map((key) => localStorage.getItem(key)).find(Boolean);
  if (!raw) {
    return {};
  }

  let blob = {};
  try {
    blob = JSON.parse(raw);
  } catch {
    return {};
  }

  const licenseCode = decodeDstV1Value(DST_V1_FIELDS.LICENSE_CODE, blob[DST_V1_FIELDS.LICENSE_CODE]);
  const deviceMac = decodeDstV1Value(DST_V1_FIELDS.DEVICE_MAC, blob[DST_V1_FIELDS.DEVICE_MAC]);
  const deviceName = decodeDstV1Value(DST_V1_FIELDS.DEVICE_NAME, blob[DST_V1_FIELDS.DEVICE_NAME]);
  const sessionLastActivity = Number(blob[DST_V1_FIELDS.SESSION_LAST_ACTIVITY]);
  const sessionExpiresAt = Number(blob[DST_V1_FIELDS.SESSION_EXPIRES_AT]);

  return {
    licenseCode,
    deviceMac,
    deviceName,
    sessionLastActivity: Number.isFinite(sessionLastActivity) ? sessionLastActivity : null,
    sessionExpiresAt: Number.isFinite(sessionExpiresAt) ? sessionExpiresAt : null,
  };
}

function readLegacyValue(keys) {
  for (const key of keys) {
    const value = localStorage.getItem(key);
    if (value != null && value !== '') {
      return value;
    }
  }
  return '';
}

function removeLegacyKeys(keys) {
  keys.forEach((key) => {
    localStorage.removeItem(key);
  });
}

let migrationPromise = null;

/**
 * Migrate legacy browser storage into Firestore.
 * License → installation doc; device identity → per-client devices collection.
 */
export function migrateLegacyLocalStorageToDatabase() {
  if (migrationPromise) {
    return migrationPromise;
  }

  migrationPromise = (async () => {
    const dstV1 = readDstV1Blob();
    const installation = await fetchInstallation({ force: true });

    const licenseCode = readLegacyValue(LEGACY_LICENSE_KEYS)
      || dstV1.licenseCode
      || installation?.licenseCode
      || '';

    const sessionLastActivity = Number(
      readLegacyValue(LEGACY_SESSION_ACTIVITY_KEYS) || dstV1.sessionLastActivity,
    );
    const sessionExpiresAt = Number(
      readLegacyValue(LEGACY_SESSION_EXPIRES_KEYS) || dstV1.sessionExpiresAt,
    );

    const legacyDeviceId = readLegacyValue(LEGACY_DEVICE_ID_KEYS)
      || installation?.deviceId
      || '';
    const legacyDeviceMac = readLegacyValue(LEGACY_DEVICE_MAC_KEYS)
      || dstV1.deviceMac
      || installation?.deviceMac
      || '';
    const legacyDeviceName = readLegacyValue(LEGACY_DEVICE_NAME_KEYS)
      || dstV1.deviceName
      || installation?.deviceName
      || '';

    const installationPatch = {};
    if (licenseCode) {
      installationPatch.licenseCode = licenseCode.replace(/\D/g, '').slice(0, 16);
    }
    if (Number.isFinite(sessionLastActivity)) {
      installationPatch.sessionLastActivity = sessionLastActivity;
    }
    if (Number.isFinite(sessionExpiresAt)) {
      installationPatch.sessionExpiresAt = sessionExpiresAt;
    }

    if (Object.keys(installationPatch).length > 0) {
      await updateInstallation(installationPatch);
    }

    await resolveClientDevice({
      deviceId: legacyDeviceId,
      deviceMac: legacyDeviceMac,
      deviceName: legacyDeviceName,
      force: true,
    });
  })()
    .catch((err) => {
      console.warn('Installation storage migration failed:', err.message);
      migrationPromise = null;
    })
    .finally(() => {
      removeLegacyKeys([
        ...LEGACY_LICENSE_KEYS,
        ...LEGACY_DEVICE_MAC_KEYS,
        ...LEGACY_DEVICE_NAME_KEYS,
        ...LEGACY_DEVICE_ID_KEYS,
        ...LEGACY_SESSION_ACTIVITY_KEYS,
        ...LEGACY_SESSION_EXPIRES_KEYS,
        ...LEGACY_AUTH_TOKEN_KEYS,
        ...DST_V1_KEYS,
        'labamove-theme-mode',
        'drewstack_theme_mode',
      ]);
    });

  return migrationPromise;
}
