/**
 * API configuration from env.
 * Local dev (vite) talks to localhost. A production build never uses localhost:
 * it uses VITE_API_URL when that value is a remote URL, otherwise the hosted API.
 */

import {
  notifySessionExpired,
  resolveAccessToken,
  retryRefreshToken,
} from '../services/sessionBridge';

const PRODUCTION_API_URL = 'https://cosmetic-reservation-system-6m6u.vercel.app';

function toAbsoluteUrl(url) {
  const value = String(url || '').trim().replace(/\/$/, '');
  if (!value) return '';
  if (/^https?:\/\//i.test(value)) return value;
  return `https://${value.replace(/^\/+/, '')}`;
}

function isLocalUrl(url) {
  return /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/i.test(url);
}

const getApiBaseUrl = () => {
  const envUrl = toAbsoluteUrl(import.meta.env.VITE_API_URL);
  const forceRemote = import.meta.env.VITE_VERCEL === 'true';

  if (import.meta.env.DEV && !forceRemote) {
    const port = import.meta.env.VITE_API_PORT || '5000';
    return `http://localhost:${port}`;
  }

  if (envUrl && !isLocalUrl(envUrl)) {
    return envUrl;
  }

  return PRODUCTION_API_URL;
};

export const API_BASE_URL = getApiBaseUrl();

/** API path segments — append to API_BASE_URL */
export const API_PATHS = {
  health: '/health',
  users: '/api/users',
  roles: '/api/roles',
  company: '/api/company',
  services: '/api/services',
  serviceTypes: '/api/service-types',
  appointments: '/api/appointments',
  notifications: '/api/notifications',
  chats: '/api/chats',
  payments: '/api/payments',
};

/** Full API URLs */
export const HEALTH_URL = `${API_BASE_URL}${API_PATHS.health}`;
export const USERS_URL = `${API_BASE_URL}${API_PATHS.users}`;
export const ROLES_URL = `${API_BASE_URL}${API_PATHS.roles}`;
export const COMPANY_URL = `${API_BASE_URL}${API_PATHS.company}`;
export const SERVICES_URL = `${API_BASE_URL}${API_PATHS.services}`;
export const SERVICES_MANAGE_URL = `${SERVICES_URL}/manage`;
export const SERVICE_TYPES_URL = `${API_BASE_URL}${API_PATHS.serviceTypes}`;
export const APPOINTMENTS_URL = `${API_BASE_URL}${API_PATHS.appointments}`;
export const NOTIFICATIONS_URL = `${API_BASE_URL}${API_PATHS.notifications}`;
export const PAYMENTS_URL = `${API_BASE_URL}${API_PATHS.payments}`;
export const AUTH_SESSION_URL = `${API_BASE_URL}/api/auth/session`;

/**
 * Shared fetch wrapper for Labamove API responses `{ success, data?, error? }`
 * @param {string} url
 * @param {RequestInit} [options]
 * @param {{ skipAuth?: boolean, _retry?: boolean }} [config]
 * @returns {Promise<{ success: boolean, data?: unknown, error?: string, message?: string }>}
 */
export async function apiRequest(url, options = {}, config = {}) {
  const { skipAuth = false, _retry = false, credentials = false } = config;
  const { headers, ...rest } = options;
  const requestHeaders = {
    'Content-Type': 'application/json',
    ...headers,
  };

  if (!skipAuth) {
    const token = await resolveAccessToken();
    if (token) {
      requestHeaders.Authorization = `Bearer ${token}`;
    }
  }

  const res = await fetch(url, {
    cache: 'no-store',
    credentials: credentials ? 'include' : 'same-origin',
    ...rest,
    headers: requestHeaders,
  });

  if (res.status === 401 && !skipAuth && !_retry) {
    const refreshed = await retryRefreshToken();
    if (refreshed) {
      return apiRequest(url, options, { skipAuth, _retry: true });
    }
    notifySessionExpired();
    throw new Error('Session expired. Please sign in again.');
  }

  let json = {};
  try {
    json = await res.json();
  } catch {
    json = {};
  }

  if (!res.ok || json.success === false) {
    if (res.status === 401 && !skipAuth) {
      notifySessionExpired();
    }
    throw new Error(json.error || `Request failed (${res.status})`);
  }

  return json;
}

/**
 * Check server connection is secured and responsive
 * @param {AbortSignal} [signal]
 * @returns {Promise<boolean>} true if server responded with OK
 */
export const checkServerConnection = async (signal) => {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 3000);
  const actualSignal = signal || controller.signal;

  try {
    const res = await fetch(HEALTH_URL, {
      method: 'GET',
      mode: 'cors',
      signal: actualSignal,
      cache: 'no-store',
    });
    clearTimeout(timeoutId);
    return res.ok;
  } catch (err) {
    clearTimeout(timeoutId);
    return false;
  }
};
