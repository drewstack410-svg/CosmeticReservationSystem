import { API_BASE_URL, apiRequest } from '../config/api';

const INSTALLATION_URL = `${API_BASE_URL}/api/installation`;

let cache = null;
let inflight = null;

export async function fetchInstallation({ force = false } = {}) {
  if (cache && !force) {
    return cache;
  }

  if (inflight && !force) {
    return inflight;
  }

  inflight = apiRequest(INSTALLATION_URL, { method: 'GET' }, { skipAuth: true, credentials: true })
    .then((json) => {
      cache = json.data ?? null;
      return cache;
    })
    .finally(() => {
      inflight = null;
    });

  return inflight;
}

export async function updateInstallation(patch) {
  const json = await apiRequest(
    INSTALLATION_URL,
    {
      method: 'PATCH',
      body: JSON.stringify(patch ?? {}),
    },
    { skipAuth: true, credentials: true },
  );
  cache = json.data ?? null;
  return cache;
}

export function clearInstallationCache() {
  cache = null;
}
