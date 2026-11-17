import { API_BASE_URL, API_PATHS, apiRequest } from '../config/api';

export const CHATS_URL = `${API_BASE_URL}${API_PATHS.chats}`;

export async function fetchChatThreads() {
  const json = await apiRequest(CHATS_URL, { method: 'GET' });
  return json.data ?? [];
}

export async function fetchChatThread(id) {
  const json = await apiRequest(`${CHATS_URL}/${id}`, { method: 'GET' });
  return json.data ?? null;
}

export async function openChatThread(customerId) {
  const json = await apiRequest(CHATS_URL, {
    method: 'POST',
    body: JSON.stringify({ customerId }),
  });
  return json.data;
}

export async function fetchChatMessages(threadId) {
  const json = await apiRequest(`${CHATS_URL}/${threadId}/messages`, { method: 'GET' });
  return json.data ?? [];
}

export async function sendChatMessage(threadId, text) {
  const json = await apiRequest(`${CHATS_URL}/${threadId}/messages`, {
    method: 'POST',
    body: JSON.stringify({ text }),
  });
  return json.data;
}

export async function markChatThreadRead(threadId) {
  const json = await apiRequest(`${CHATS_URL}/${threadId}/read`, {
    method: 'PATCH',
  });
  return json.data;
}
