import { API_BASE_URL, apiRequest } from '../config/api';

const SETTINGS_URL = `${API_BASE_URL}/api/settings`;

export async function fetchSettings() {
  const json = await apiRequest(SETTINGS_URL, { method: 'GET' });
  return json.data ?? null;
}

export async function fetchPublicSettings() {
  const json = await apiRequest(`${SETTINGS_URL}/public`, { method: 'GET' }, { skipAuth: true });
  return json.data ?? null;
}

export async function saveSettings({ smtp, termsAndConditions, legalContent, updatedBy }) {
  const json = await apiRequest(SETTINGS_URL, {
    method: 'PUT',
    body: JSON.stringify({ smtp, termsAndConditions, legalContent, updatedBy }),
  });
  return json.data ?? null;
}

export async function saveSmtpSettings({ smtp, updatedBy }) {
  return saveSettings({ smtp, updatedBy });
}

export async function saveTermsSettings({ termsAndConditions, updatedBy }) {
  return saveSettings({ termsAndConditions, updatedBy });
}

export async function saveLegalSettings({ legalContent, termsAndConditions, updatedBy }) {
  return saveSettings({ legalContent, termsAndConditions, updatedBy });
}

export async function sendSmtpTestEmail() {
  const json = await apiRequest(`${SETTINGS_URL}/smtp/test`, {
    method: 'POST',
    body: JSON.stringify({}),
  });
  return json;
}
