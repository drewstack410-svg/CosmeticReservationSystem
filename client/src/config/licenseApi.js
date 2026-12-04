/**
 * License API paths — email + webhook (DrewStack Model A).
 */

import { API_BASE_URL } from './api';

export const LICENSE_API_BASE_URL = API_BASE_URL;

export const LICENSE_API_PATHS = {
  status: '/api/licenses/status',
  refresh: '/api/licenses/refresh',
  deactivate: '/api/licenses/deactivate',
  releaseSession: '/api/licenses/release-session',
  takeoverSession: '/api/licenses/takeover-session',
};

export const LICENSE_STATUS_URL = `${LICENSE_API_BASE_URL}${LICENSE_API_PATHS.status}`;
export const LICENSE_REFRESH_URL = `${LICENSE_API_BASE_URL}${LICENSE_API_PATHS.refresh}`;
export const LICENSE_DEACTIVATE_URL = `${LICENSE_API_BASE_URL}${LICENSE_API_PATHS.deactivate}`;
export const LICENSE_RELEASE_SESSION_URL = `${LICENSE_API_BASE_URL}${LICENSE_API_PATHS.releaseSession}`;
export const LICENSE_TAKEOVER_SESSION_URL = `${LICENSE_API_BASE_URL}${LICENSE_API_PATHS.takeoverSession}`;
