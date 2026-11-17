const {
  runAppointmentReminders,
} = require('../services/appointmentReminderService');

function authorizeCron(req) {
  const secret = String(process.env.CRON_SECRET || '').trim();
  if (!secret) {
    // Allow in local/dev when no secret is configured.
    return !process.env.VERCEL;
  }

  const header = String(req.headers.authorization || '').trim();
  if (header === `Bearer ${secret}`) return true;

  const querySecret = String(req.query?.secret || req.headers['x-cron-secret'] || '').trim();
  return querySecret === secret;
}

/**
 * GET/POST /api/cron/appointment-reminders
 * Sends email + system notifications for visits within 24 hours.
 */
async function appointmentReminders(req, res) {
  if (!authorizeCron(req)) {
    return res.status(401).json({ success: false, error: 'Unauthorized' });
  }

  try {
    const result = await runAppointmentReminders();
    res.json({
      success: true,
      data: result,
    });
  } catch (err) {
    console.error('Appointment reminder cron failed:', err.message);
    res.status(500).json({ success: false, error: err.message });
  }
}

module.exports = {
  appointmentReminders,
};
