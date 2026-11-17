const path = require('path');
const dotenv = require('dotenv');

// Load local .env before any module that reads process.env
dotenv.config({ path: path.join(__dirname, '.env') });

const express = require('express');
const cors = require('cors');
const { getFirebaseAdmin } = require('./config/firebaseAdmin');
const { isCapstone } = require('./config/capstone');
const { getLicenseSystemId } = require('./config/license');
const userRoutes = require('./routes/userRoutes');
const roleRoutes = require('./routes/roleRoutes');
const themeRoutes = require('./routes/themeRoutes');
const companyRoutes = require('./routes/companyRoutes');
const authRoutes = require('./routes/authRoutes');
const licenseRoutes = require('./routes/licenseRoutes');
const settingsRoutes = require('./routes/settingsRoutes');
const installationRoutes = require('./routes/installationRoutes');
const deviceRoutes = require('./routes/deviceRoutes');
const downloadRoutes = require('./routes/downloadRoutes');
const serviceRoutes = require('./routes/serviceRoutes');
const paymentRoutes = require('./routes/payments');
const appointmentRoutes = require('./routes/appointmentRoutes');
const notificationRoutes = require('./routes/notificationRoutes');
const chatRoutes = require('./routes/chatRoutes');
const cronRoutes = require('./routes/cronRoutes');
const { handlePaymongoWebhook } = require('./controllers/paymentController');
const {
  runAppointmentReminders,
} = require('./services/appointmentReminderService');

const app = express();
const PORT = process.env.PORT || 5000;

const parseOrigins = (value) =>
  String(value || '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

const allowedOrigins = [
  ...new Set([
    'http://localhost:5173',
    'https://pose-aesthetic-clinic.vercel.app',
    ...parseOrigins(process.env.CLIENT_URL),
    ...parseOrigins(process.env.CORS_ORIGIN),
  ]),
];

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error(`CORS: origin ${origin} not allowed`));
      }
    },
    credentials: true,
  }),
);

app.post(
  '/api/payments/webhook',
  express.raw({ type: 'application/json' }),
  handlePaymongoWebhook,
);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.get('/', (req, res) => {
  res.json({ message: 'Labamove API is running' });
});

app.get('/health', (req, res) => {
  try {
    const admin = getFirebaseAdmin();
    res.json({
      status: 'OK',
      firebase: admin.getApps().length > 0 ? 'connected' : 'disconnected',
      isCapstone: isCapstone(),
      licenseSystemId: getLicenseSystemId(),
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    console.error('Health check failed:', err.message);
    res.status(503).json({
      status: 'degraded',
      firebase: 'disconnected',
      isCapstone: isCapstone(),
      licenseSystemId: getLicenseSystemId(),
      error: err.message,
      timestamp: new Date().toISOString(),
    });
  }
});

app.use('/api/auth', authRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/api/installation', installationRoutes);
app.use('/api/devices', deviceRoutes);

// Licensing (DrewStack Model A — webhook + seat emails + login slots)
app.use('/api/licenses', licenseRoutes);
app.post('/hooks/drewstack', licenseRoutes.handleDrewStackWebhook);
app.post('/api/hooks/drewstack', licenseRoutes.handleDrewStackWebhook);
app.use('/api/users', userRoutes);
app.use('/api/roles', roleRoutes);
app.use('/api/theme', themeRoutes);
app.use('/api/company', companyRoutes);
app.use('/api/downloads', downloadRoutes);
app.use('/api/services', serviceRoutes);
app.use('/api/service-types', require('./routes/serviceTypeRoutes'));
app.use('/api/payments', paymentRoutes);
app.use('/api/appointments', appointmentRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/chats', chatRoutes);
app.use('/api/cron', cronRoutes);

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({
    success: false,
    error: process.env.NODE_ENV === 'production' ? 'Internal server error' : err.message,
  });
});

// Local development only — Vercel uses the exported app as a serverless function
if (!process.env.VERCEL) {
  app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
    try {
      getFirebaseAdmin();
      console.log('Firebase Admin: initialized');
    } catch (err) {
      console.error('Firebase Admin: not initialized —', err.message);
    }

    // Local stand-in for Vercel Cron: check every 15 minutes.
    const REMINDER_INTERVAL_MS = 15 * 60 * 1000;
    const runLocalReminders = () => {
      runAppointmentReminders()
        .then((result) => {
          if (result.sent > 0 || result.failed > 0) {
            console.log('Appointment reminders:', result);
          }
        })
        .catch((err) => {
          console.warn('Appointment reminder sweep failed:', err.message);
        });
    };
    setTimeout(runLocalReminders, 20_000);
    setInterval(runLocalReminders, REMINDER_INTERVAL_MS);
  });
}

module.exports = app;
