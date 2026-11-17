import { SERVICE_TYPES_URL, apiRequest } from '../config/api';

export async function fetchServiceTypes() {
  const json = await apiRequest(SERVICE_TYPES_URL, { method: 'GET' });
  return json.data ?? [];
}

export async function createServiceType(payload) {
  const json = await apiRequest(SERVICE_TYPES_URL, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return json.data;
}

export async function updateServiceType(id, payload) {
  const json = await apiRequest(`${SERVICE_TYPES_URL}/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
  return json.data;
}

export async function deleteServiceType(id) {
  await apiRequest(`${SERVICE_TYPES_URL}/${id}`, { method: 'DELETE' });
}
