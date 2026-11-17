const fs = require('fs');
const path = require('path');

const credentialsPath = path.join(__dirname, '..', 'credentials.json');
const envPath = path.join(__dirname, '..', '.env');

const sa = JSON.parse(fs.readFileSync(credentialsPath, 'utf8'));

const envLines = [
  'PORT=5000',
  `FIREBASE_TYPE=${sa.type}`,
  `FIREBASE_PROJECT_ID=${sa.project_id}`,
  `FIREBASE_PRIVATE_KEY_ID=${sa.private_key_id}`,
  `FIREBASE_PRIVATE_KEY="${sa.private_key.replace(/\n/g, '\\n')}"`,
  `FIREBASE_CLIENT_EMAIL=${sa.client_email}`,
  `FIREBASE_CLIENT_ID=${sa.client_id}`,
  `FIREBASE_AUTH_URI=${sa.auth_uri}`,
  `FIREBASE_TOKEN_URI=${sa.token_uri}`,
  `FIREBASE_AUTH_PROVIDER_X509_CERT_URL=${sa.auth_provider_x509_cert_url}`,
  `FIREBASE_CLIENT_X509_CERT_URL=${sa.client_x509_cert_url}`,
  `FIREBASE_UNIVERSE_DOMAIN=${sa.universe_domain}`,
  '',
];

fs.writeFileSync(envPath, envLines.join('\n'));
console.log('Updated .env with all Firebase service account fields');
