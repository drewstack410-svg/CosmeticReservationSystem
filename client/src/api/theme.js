import { API_BASE_URL, apiRequest } from '../config/api';

/** Theme palette API — mounted at /api/theme on the server */
export const THEME_PATH = '/api/theme';
export const THEME_URL = `${API_BASE_URL}${THEME_PATH}`;

/**
 * GET /api/theme — load saved palette (null if none)
 */
export async function fetchTheme() {
  const json = await apiRequest(THEME_URL, { method: 'GET' });
  return json.data ?? null;
}

/**
 * PUT /api/theme — save palette
 * @param {{ palette: object, updatedBy?: string|null }} payload
 */
export async function saveTheme({ palette, updatedBy }) {
  const json = await apiRequest(THEME_URL, {
    method: 'PUT',
    body: JSON.stringify({ palette, updatedBy }),
  });
  return json.data;
}

/**
 * DELETE /api/theme — remove saved palette (falls back to colors.js defaults)
 */
export async function resetTheme() {
  return apiRequest(THEME_URL, { method: 'DELETE' });
}
