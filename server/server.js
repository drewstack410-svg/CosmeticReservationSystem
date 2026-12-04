const cluster = require('cluster');
const os = require('os');
const path = require('path');
const dotenv = require('dotenv');

// Load local .env before any module that reads process.env
dotenv.config({ path: path.join(__dirname, '.env') });

const express = require('express');
const helmet = require('helmet');
const { getFirebaseAdmin } = require('./config/firebaseAdmin');
const { isCapstone } = require('./config/capstone');
const { getLicenseSystemId, isLicensingEnabled } = require('./config/license');
const userRoutes = require('./routes/userRoutes');
const roleRoutes = require('./routes/roleRoutes');
const themeRoutes = require('./routes/themeRoutes');
const companyRoutes = require('./routes/companyRoutes');
const authRoutes = require('./routes/authRoutes');
const licenseRoutes = require('./routes/licenseRoutes');
const { logDrewStackConnection } = require('./services/licenseService');
const settingsRoutes = require('./routes/settingsRoutes');
const installationRoutes = require('./routes/installationRoutes');
const downloadRoutes = require('./routes/downloadRoutes');
const serviceRoutes = require('./routes/serviceRoutes');
const paymentRoutes = require('./routes/payments');
const appointmentRoutes = require('./routes/appointmentRoutes');
const notificationRoutes = require('./routes/notificationRoutes');
const chatRoutes = require('./routes/chatRoutes');
const { handlePaymongoWebhook } = require('./controllers/paymentController');
const { apiRateLimit } = require('./middleware/rateLimit');

const app = express();
const PORT = process.env.PORT || 5000;

function trustProxySetting() {
  const raw = process.env.TRUST_PROXY;
  if (raw == null || raw === '') return 1;
  if (raw === 'false' || raw === '0') return false;
  if (raw === 'true') return true;
  const hops = Number(raw);
  return Number.isFinite(hops) ? hops : 1;
}

function workerCount() {
  if (process.env.VERCEL) return 1;
  if (process.env.WEB_CONCURRENCY != null && process.env.WEB_CONCURRENCY !== '') {
    const configured = Number(process.env.WEB_CONCURRENCY);
    return Number.isFinite(configured) && configured > 0 ? configured : 1;
  }
  if (process.env.NODE_ENV === 'production') {
    const cpus = typeof os.availableParallelism === 'function'
      ? os.availableParallelism()
      : os.cpus().length;
    return Math.max(1, Math.min(4, cpus));
  }
  return 1;
}

// One hop by default so req.ip is the client behind nginx, a cloud load balancer, or Vercel.
app.set('trust proxy', trustProxySetting());

const parseOrigins = (value) =>
  String(value || '')
    .split(',')
    .map((origin) => origin.trim().replace(/\/$/, ''))
    .filter(Boolean);

const allowedOrigins = [
  ...new Set([
    'http://localhost:5173',
    'https://pose-aesthetic-clinic.vercel.app',
    'https://cosmetic-reservation-system.vercel.app',
    ...parseOrigins(process.env.CLIENT_URL),
    ...parseOrigins(process.env.CORS_ORIGIN),
  ]),
];

app.use(helmet({
  contentSecurityPolicy: false,
  crossOriginEmbedderPolicy: false,
  crossOriginResourcePolicy: { policy: 'cross-origin' },
}));

app.use((req, res, next) => {
  const requestOrigin = String(req.headers.origin || '').trim().replace(/\/$/, '');
  if (requestOrigin && allowedOrigins.includes(requestOrigin)) {
    res.setHeader('Access-Control-Allow-Origin', requestOrigin);
    res.setHeader('Access-Control-Allow-Credentials', 'true');
    res.setHeader('Vary', 'Origin');
  }

  if (req.method === 'OPTIONS') {
    res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,PATCH,DELETE,OPTIONS');
    res.setHeader(
      'Access-Control-Allow-Headers',
      req.headers['access-control-request-headers'] || 'Content-Type, Authorization',
    );
    return res.sendStatus(204);
  }

  return next();
});

app.use(apiRateLimit);

app.post(
  '/api/payments/webhook',
  express.raw({ type: 'application/json' }),
  handlePaymongoWebhook,
);

app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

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
      licensingEnabled: isLicensingEnabled(),
      licenseSystemId: getLicenseSystemId(),
      timestamp: new Date().toISOString(),
    });
  } catch (err) {
    console.error('Health check failed:', err.message);
    res.status(503).json({
      status: 'degraded',
      firebase: 'disconnected',
      timestamp: new Date().toISOString(),
    });
  }
});

app.use('/api/auth', authRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/api/installation', installationRoutes);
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

app.use((err, req, res, next) => {
  console.error(err);
  res.status(500).json({
    success: false,
    error: process.env.NODE_ENV === 'production' ? 'Internal server error' : err.message,
  });
});

function listen() {
  app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT} (pid ${process.pid})`);
    try {
      getFirebaseAdmin();
      console.log('Firebase Admin: initialized');
    } catch (err) {
      console.error('Firebase Admin: not initialized —', err.message);
    }
    logDrewStackConnection();
  });
}

// Local and VM hosts only. Vercel load-balances the exported app itself.
const workers = workerCount();
if (!process.env.VERCEL && cluster.isPrimary && workers > 1) {
  console.log(`Load balancing ${workers} workers on port ${PORT}`);
  for (let index = 0; index < workers; index += 1) {
    cluster.fork();
  }
  cluster.on('exit', (worker, code) => {
    if (code !== 0 && !worker.exitedAfterDisconnect) {
      console.error(`Worker ${worker.process.pid} stopped (${code}). Starting a replacement.`);
      cluster.fork();
    }
  });
} else if (!process.env.VERCEL) {
  listen();
}

module.exports = app;
