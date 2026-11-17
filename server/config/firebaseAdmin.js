const { initializeApp, cert, getApps } = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');

const ENV_KEYS = {
  type: 'FIREBASE_TYPE',
  project_id: 'FIREBASE_PROJECT_ID',
  private_key_id: 'FIREBASE_PRIVATE_KEY_ID',
  private_key: 'FIREBASE_PRIVATE_KEY',
  client_email: 'FIREBASE_CLIENT_EMAIL',
  client_id: 'FIREBASE_CLIENT_ID',
  auth_uri: 'FIREBASE_AUTH_URI',
  token_uri: 'FIREBASE_TOKEN_URI',
  auth_provider_x509_cert_url: 'FIREBASE_AUTH_PROVIDER_X509_CERT_URL',
  client_x509_cert_url: 'FIREBASE_CLIENT_X509_CERT_URL',
  universe_domain: 'FIREBASE_UNIVERSE_DOMAIN',
};

const DEFAULTS = {
  type: 'service_account',
  auth_uri: 'https://accounts.google.com/o/oauth2/auth',
  token_uri: 'https://oauth2.googleapis.com/token',
  auth_provider_x509_cert_url: 'https://www.googleapis.com/oauth2/v1/certs',
  universe_domain: 'googleapis.com',
};

function normalizePrivateKey(value) {
  if (!value) return value;
  return value.replace(/\\n/g, '\n').trim();
}

function getServiceAccountFromEnv() {
  const serviceAccount = {
    type: process.env.FIREBASE_TYPE || DEFAULTS.type,
    project_id: process.env.FIREBASE_PROJECT_ID,
    private_key_id: process.env.FIREBASE_PRIVATE_KEY_ID,
    private_key: normalizePrivateKey(process.env.FIREBASE_PRIVATE_KEY),
    client_email: process.env.FIREBASE_CLIENT_EMAIL,
    client_id: process.env.FIREBASE_CLIENT_ID,
    auth_uri: process.env.FIREBASE_AUTH_URI || DEFAULTS.auth_uri,
    token_uri: process.env.FIREBASE_TOKEN_URI || DEFAULTS.token_uri,
    auth_provider_x509_cert_url:
      process.env.FIREBASE_AUTH_PROVIDER_X509_CERT_URL || DEFAULTS.auth_provider_x509_cert_url,
    client_x509_cert_url: process.env.FIREBASE_CLIENT_X509_CERT_URL,
    universe_domain: process.env.FIREBASE_UNIVERSE_DOMAIN || DEFAULTS.universe_domain,
  };

  const required = [
    'project_id',
    'private_key_id',
    'private_key',
    'client_email',
    'client_id',
    'client_x509_cert_url',
  ];

  const missing = required.filter((key) => !serviceAccount[key]);
  if (missing.length) {
    throw new Error(
      `Missing Firebase credentials: ${missing.map((key) => ENV_KEYS[key]).join(', ')}`,
    );
  }

  return serviceAccount;
}

let firebaseAdmin = null;

function getFirebaseAdmin() {
  if (firebaseAdmin) return firebaseAdmin;

  const serviceAccount = getServiceAccountFromEnv();

  if (!getApps().length) {
    initializeApp({
      credential: cert(serviceAccount),
    });
    console.log(`Firebase Admin initialized (project: ${serviceAccount.project_id})`);
  }

  firebaseAdmin = {
    getApps,
    auth: getAuth(),
  };

  return firebaseAdmin;
}

module.exports = {
  getFirebaseAdmin,
  getApps,
};
