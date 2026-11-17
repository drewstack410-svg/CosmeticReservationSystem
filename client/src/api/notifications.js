import { NOTIFICATIONS_URL, apiRequest } from '../config/api';

export async function fetchNotifications() {
  const json = await apiRequest(NOTIFICATIONS_URL, { method: 'GET' });
  return json.data ?? [];
}

export async function markNotificationRead(id) {
  const json = await apiRequest(`${NOTIFICATIONS_URL}/${id}/read`, {
    method: 'PATCH',
  });
  return json.data;
}

export async function markAllNotificationsRead() {
  const json = await apiRequest(`${NOTIFICATIONS_URL}/read-all`, {
    method: 'PATCH',
  });
  return json.data;
}
