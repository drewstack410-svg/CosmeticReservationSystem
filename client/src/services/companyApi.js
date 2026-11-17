import { COMPANY_URL, apiRequest } from '../config/api';

export async function fetchCompany() {
  const json = await apiRequest(COMPANY_URL, { method: 'GET' });
  return json.data ?? null;
}

export async function saveCompany({ profile, updatedBy }) {
  const json = await apiRequest(COMPANY_URL, {
    method: 'PUT',
    body: JSON.stringify({ profile, updatedBy }),
  });
  return json.data;
}

export async function resetCompany() {
  return apiRequest(COMPANY_URL, { method: 'DELETE' });
}
