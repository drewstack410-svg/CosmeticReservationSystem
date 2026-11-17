import { API_BASE_URL, apiRequest } from '../config/api';

const DEVICES_URL = `${API_BASE_URL}/api/devices`;

let cache = null;
let inflight = null;

export async function resolveClientDevice({
  deviceId,
  deviceMac = '',
  deviceName = '',
  force = false,
} = {}) {
  if (cache && !force) {
    return cache;
  }

  if (inflight && !force) {
    return inflight;
  }

  inflight = apiRequest(
    `${DEVICES_URL}/resolve`,
    {
      method: 'POST',
      body: JSON.stringify({
        deviceId: deviceId || undefined,
        deviceMac: deviceMac || undefined,
        deviceName: deviceName || undefined,
      }),
    },
    { skipAuth: true, credentials: true },
  )
    .then((json) => {
      cache = json.data ?? null;
      return cache;
    })
    .finally(() => {
      inflight = null;
    });

  return inflight;
}

export function clearClientDeviceCache() {
  cache = null;
}
