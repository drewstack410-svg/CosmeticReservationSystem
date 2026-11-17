import { USERS_URL, apiRequest } from '../config/api';

export const USER_PATH = '/api/users';
export const CUSTOMER_ROLE_KEY = 'customer';
export const DOCTOR_ROLE_KEY = 'doctor';
export const USER_ROLES = ['admin', 'doctor', 'staff', 'customer'];

export function isDoctorRole(role) {
  return String(role || '').trim().toLowerCase() === DOCTOR_ROLE_KEY;
}

export function normalizeUserSpecialties(user) {
  if (Array.isArray(user?.specialties)) {
    return user.specialties
      .map((item) => String(item || '').trim())
      .filter(Boolean);
  }

  const legacy = user?.specialty?.trim();
  return legacy ? [legacy] : [];
}

export function formatDoctorSpecialtiesLabel(user) {
  return normalizeUserSpecialties(user).join(', ');
}

export function formatMemberRoleLabel(user, roleLabelByKey = {}) {
  const roleKey = user?.role || '';
  const base = roleLabelByKey[roleKey] || roleKey || 'staff';
  if (isDoctorRole(roleKey)) {
    const specialties = formatDoctorSpecialtiesLabel(user);
    if (specialties) return specialties;
  }
  return base;
}

export async function fetchUsers() {
  const json = await apiRequest(USERS_URL, { method: 'GET' });
  return json.data ?? [];
}

export async function fetchLandingTeam() {
  const json = await apiRequest(`${USERS_URL}/landing-team`, { method: 'GET' });
  return json.data ?? [];
}

export async function fetchDoctors(specialty = '') {
  const query = specialty ? `?specialty=${encodeURIComponent(specialty)}` : '';
  const json = await apiRequest(`${USERS_URL}/doctors${query}`, { method: 'GET' }, { skipAuth: true });
  return json.data ?? [];
}

export async function fetchDoctorSpecialties() {
  const json = await apiRequest(`${USERS_URL}/doctor-specialties`, { method: 'GET' });
  return json.data ?? [];
}

export async function fetchUser(id) {
  const json = await apiRequest(`${USERS_URL}/${id}`, { method: 'GET' });
  return json.data ?? null;
}

export async function createUser(payload) {
  const json = await apiRequest(USERS_URL, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return json.data;
}

export async function updateUser(id, payload) {
  const json = await apiRequest(`${USERS_URL}/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
  return json.data;
}

export async function deleteUser(id) {
  return apiRequest(`${USERS_URL}/${id}`, { method: 'DELETE' });
}

export async function archiveUser(id) {
  const json = await apiRequest(`${USERS_URL}/${id}/archive`, { method: 'POST' });
  return json.data;
}

export async function unarchiveUser(id) {
  const json = await apiRequest(`${USERS_URL}/${id}/unarchive`, { method: 'POST' });
  return json.data;
}

export function isUserArchived(user) {
  if (!user) return false;
  if (user.archived === true || user.archived === 'true' || user.archived === 1) return true;
  return false;
}

export function formatUserName(user) {
  if (!user) return '';
  const parts = [user.firstName, user.middleName, user.lastName].filter(Boolean);
  const fullName = parts.join(' ').trim();
  return fullName || user.displayName || user.email || '—';
}

export const emptyUserForm = {
  firstName: '',
  middleName: '',
  lastName: '',
  email: '',
  role: 'admin',
  specialties: [],
  displayName: '',
  photoURL: '',
  showOnLandingPage: false,
  landingDescription: '',
  isVip: false,
  password: '',
  confirmPassword: '',
  photoFile: null,
};
