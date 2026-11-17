import { resolveClientDevice } from '../api/devices';

/**
 * Resolve this browser's licensed device identity from the database.
 * Each client gets its own device record for DrewStack user-limit registration.
 * @returns {Promise<{ macAddress: string, laptopName: string, deviceId: string }>}
 */
export async function getDeviceIdentity() {
  const device = await resolveClientDevice();

  return {
    macAddress: device?.deviceMac || '',
    laptopName: device?.deviceName || 'DEVICE',
    deviceId: device?.id || '',
  };
}
