import { APPOINTMENTS_URL, apiRequest } from '../config/api';

export async function fetchAppointments() {
  const json = await apiRequest(APPOINTMENTS_URL, { method: 'GET' });
  return json.data ?? [];
}

export async function fetchAppointment(id) {
  const json = await apiRequest(`${APPOINTMENTS_URL}/${id}`, { method: 'GET' });
  return json.data;
}

export async function fetchBookedSlots({ doctor, date }) {
  const params = new URLSearchParams({
    doctor: String(doctor || '').trim(),
    date: String(date || '').trim(),
  });
  const json = await apiRequest(`${APPOINTMENTS_URL}/booked-slots?${params}`, {
    method: 'GET',
  });
  return json.data?.timeSlots ?? [];
}

/** Public client ratings for the landing page (no auth). */
export async function fetchPublicReviews({ limit = 12 } = {}) {
  const params = new URLSearchParams({
    limit: String(limit),
  });
  const json = await apiRequest(
    `${APPOINTMENTS_URL}/reviews?${params}`,
    { method: 'GET' },
    { skipAuth: true },
  );
  return Array.isArray(json.data) ? json.data : [];
}

export async function submitAppointmentReview(id, { rating, comment }) {
  const json = await apiRequest(`${APPOINTMENTS_URL}/${id}/review`, {
    method: 'POST',
    body: JSON.stringify({ rating, comment }),
  });
  return json.data;
}

export async function updateAppointment(id, payload) {
  const json = await apiRequest(`${APPOINTMENTS_URL}/${id}`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
  return json.data;
}
