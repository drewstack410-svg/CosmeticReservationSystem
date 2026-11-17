import { SESSION_EVENTS, dispatchSessionExpired } from '../utils/sessionStorage';

let getAccessTokenHandler = null;
let refreshAccessTokenHandler = null;
let onSessionExpiredHandler = null;

export function registerSessionHandlers({
  getAccessToken,
  refreshAccessToken,
  onSessionExpired,
}) {
  getAccessTokenHandler = getAccessToken;
  refreshAccessTokenHandler = refreshAccessToken;
  onSessionExpiredHandler = onSessionExpired;
}

export async function resolveAccessToken() {
  if (getAccessTokenHandler) {
    const token = await getAccessTokenHandler();
    if (token) return token;
  }
  return null;
}

export async function retryRefreshToken() {
  if (!refreshAccessTokenHandler) {
    return null;
  }
  return refreshAccessTokenHandler();
}

export function notifySessionExpired() {
  if (onSessionExpiredHandler) {
    onSessionExpiredHandler();
    return;
  }
  dispatchSessionExpired();
}
