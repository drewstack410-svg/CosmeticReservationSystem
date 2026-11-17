/**
 * License API paths — email + webhook + QR activation (DrewStack Model A).
 * @see HOW_TO_INTEGRATE_LICENSE_OTHER_SYSTEMS.md
 * @see LICENSE_QR_INTEGRATION.md
 */

import { API_BASE_URL } from './api';

export const LICENSE_API_BASE_URL = API_BASE_URL;

export const LICENSE_API_PATHS = {
  status: '/api/licenses/status',
  refresh: '/api/licenses/refresh',
  deactivate: '/api/licenses/deactivate',
  releaseSession: '/api/licenses/release-session',
  takeoverSession: '/api/licenses/takeover-session',
  qrChallenge: '/api/licenses/qr-challenge',
};

export const LICENSE_STATUS_URL = `${LICENSE_API_BASE_URL}${LICENSE_API_PATHS.status}`;
export const LICENSE_REFRESH_URL = `${LICENSE_API_BASE_URL}${LICENSE_API_PATHS.refresh}`;
export const LICENSE_DEACTIVATE_URL = `${LICENSE_API_BASE_URL}${LICENSE_API_PATHS.deactivate}`;
export const LICENSE_RELEASE_SESSION_URL = `${LICENSE_API_BASE_URL}${LICENSE_API_PATHS.releaseSession}`;
export const LICENSE_TAKEOVER_SESSION_URL = `${LICENSE_API_BASE_URL}${LICENSE_API_PATHS.takeoverSession}`;
export const LICENSE_QR_CHALLENGE_URL = `${LICENSE_API_BASE_URL}${LICENSE_API_PATHS.qrChallenge}`;
