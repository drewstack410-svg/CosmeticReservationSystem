const deviceModel = require('../models/device');
const { getDeviceIdFromRequest, setDeviceIdCookie } = require('../utils/deviceCookie');

async function resolveDevice(req, res) {
  try {
    const body = req.body && typeof req.body === 'object' ? req.body : {};
    const cookieDeviceId = getDeviceIdFromRequest(req);

    const device = await deviceModel.resolveDevice({
      deviceId: body.deviceId || cookieDeviceId,
      deviceMac: body.deviceMac,
      deviceName: body.deviceName,
    });

    setDeviceIdCookie(res, device.id);
    res.json({ success: true, data: device });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
}

async function getDevices(req, res) {
  try {
    const devices = await deviceModel.listDevices();
    res.json({ success: true, data: devices });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
}

module.exports = {
  resolveDevice,
  getDevices,
};
