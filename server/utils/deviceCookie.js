const DEVICE_COOKIE_NAME = 'drewstack_device_id';
const COOKIE_MAX_AGE_SEC = 60 * 60 * 24 * 365 * 5;

function getDeviceIdFromRequest(req) {
  const header = req.headers.cookie || '';
  const match = header.match(new RegExp(`(?:^|;\\s*)${DEVICE_COOKIE_NAME}=([^;]*)`));
  return match ? decodeURIComponent(match[1]).trim() : '';
}

function setDeviceIdCookie(res, deviceId) {
  if (!deviceId) return;

  const secure = process.env.NODE_ENV === 'production';
  const parts = [
    `${DEVICE_COOKIE_NAME}=${encodeURIComponent(deviceId)}`,
    'Path=/',
    `Max-Age=${COOKIE_MAX_AGE_SEC}`,
    'HttpOnly',
    'SameSite=Lax',
  ];

  if (secure) {
    parts.push('Secure');
  }

  res.setHeader('Set-Cookie', parts.join('; '));
}

module.exports = {
  DEVICE_COOKIE_NAME,
  getDeviceIdFromRequest,
  setDeviceIdCookie,
};
