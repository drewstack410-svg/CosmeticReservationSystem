const {
  listNotificationsForUser,
  markAllNotificationsRead,
  markNotificationRead,
} = require('../services/notificationService');

async function listNotifications(req, res) {
  try {
    const items = await listNotificationsForUser({
      userId: req.userId,
      role: req.userProfile?.role,
    });

    res.json({
      success: true,
      data: items,
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
}

async function markRead(req, res) {
  try {
    const { id } = req.params;
    if (!id) {
      return res.status(400).json({ success: false, error: 'Notification id is required' });
    }

    const data = await markNotificationRead({
      id,
      userId: req.userId,
      role: req.userProfile?.role,
    });

    res.json({
      success: true,
      data,
    });
  } catch (err) {
    res.status(err.statusCode || 500).json({ success: false, error: err.message });
  }
}

async function markAllRead(req, res) {
  try {
    const count = await markAllNotificationsRead({
      userId: req.userId,
      role: req.userProfile?.role,
    });

    res.json({
      success: true,
      data: { count },
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
}

module.exports = {
  listNotifications,
  markRead,
  markAllRead,
};
