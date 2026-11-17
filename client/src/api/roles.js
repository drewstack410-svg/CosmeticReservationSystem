import { ROLES_URL, apiRequest } from '../config/api';

export const SYSTEM_ROLE_KEYS = ['admin', 'doctor', 'staff'];

/** Not shown on the Access page — signup / member types, not configurable roles */
export const ACCESS_HIDDEN_ROLE_KEYS = new Set(['staff', 'customer']);

/** Sidebar menu permissions shown on the Access page (Dashboard is always available) */
export const ROLE_PERMISSIONS = [
  {
    key: 'user',
    label: 'User',
    description: 'Manage access rights and member accounts',
  },
  {
    key: 'services',
    label: 'Services',
    description: 'View and manage the clinic services catalog',
  },
  {
    key: 'appointments',
    label: 'Appointments',
    description: 'View and manage customer appointments',
  },
  {
    key: 'messages',
    label: 'Messages',
    description: 'Chat with customers from the clinic inbox',
  },
];

export const MANAGED_PERMISSION_KEYS = ROLE_PERMISSIONS.map((item) => item.key);

/** Permission keys managed outside Access toggles (kept when saving Access rights) */
const PRESERVED_PERMISSION_KEYS = new Set(['theme', 'company']);

export function isSystemRole(role) {
  if (!role) return false;
  return Boolean(role.isSystem) || SYSTEM_ROLE_KEYS.includes(role.key);
}

/** Map stored permissions (incl. legacy aliases) to toggle state */
export function normalizePermissionList(permissions) {
  if (!permissions) return [];
  if (Array.isArray(permissions)) {
    return permissions.filter(Boolean);
  }
  if (typeof permissions === 'object') {
    return Object.values(permissions).filter(Boolean);
  }
  return [];
}

export function getEffectivePermissions(role) {
  const perms = new Set();

  for (const key of normalizePermissionList(role?.permissions)) {
    if (key === 'theme' || key === 'company') {
      perms.add('theme');
    }
    if (key === 'user' || key === 'users' || key === 'access' || key === 'staff') {
      perms.add('user');
    }
    if (key === 'services' || key === 'service') {
      perms.add('services');
    }
    if (key === 'appointments' || key === 'appointment') {
      perms.add('appointments');
    }
    if (key === 'messages' || key === 'chat' || key === 'chats') {
      perms.add('messages');
    }
  }

  return perms;
}

export function hasThemeAccess(permissions) {
  return permissions.has('theme') || permissions.has('company');
}

export function hasUserAccess(permissions) {
  return (
    permissions.has('user')
    || permissions.has('users')
    || permissions.has('access')
    || permissions.has('staff')
  );
}

export function hasServicesAccess(permissions) {
  return permissions.has('services') || permissions.has('service');
}

export function hasAppointmentsAccess(permissions) {
  return permissions.has('appointments') || permissions.has('appointment');
}

export function hasMessagesAccess(permissions) {
  return (
    permissions.has('messages')
    || permissions.has('chat')
    || permissions.has('chats')
  );
}

export function normalizeRoleLookup(value) {
  return String(value || '').trim().toLowerCase();
}

export function isCustomerRole(roleValue) {
  const key = normalizeRoleLookup(roleValue);
  return key === 'customer' || key === 'patient' || key === 'client';
}

export function isDoctorRoleKey(roleValue) {
  return normalizeRoleLookup(roleValue) === 'doctor';
}

/** Receptionist role key is stored as `staff` (label Receptionist). */
export function isReceptionistRole(roleValue) {
  const key = normalizeRoleLookup(roleValue);
  return key === 'staff' || key === 'receptionist';
}

/** Admin or receptionist (staff) — front desk operations */
export function isFrontDeskRole(roleValue) {
  const key = normalizeRoleLookup(roleValue);
  return key === 'admin' || key === 'staff' || key === 'receptionist';
}

/** Analytics is for admin/doctor — not customers or receptionist. */
export function canAccessAnalytics(roleValue) {
  if (isCustomerRole(roleValue) || isReceptionistRole(roleValue)) return false;
  return true;
}

/** Approve / reject pending reservations */
export function canApproveReservations(roleValue) {
  return isFrontDeskRole(roleValue);
}

/** Record payment method on Point of Sale / Transactions */
export function canManageTransactions(roleValue) {
  return isFrontDeskRole(roleValue);
}

/** Find a role record from a user's stored role value (key, id, or label) */
export function findRoleForUser(roleValue, roles = []) {
  if (!roleValue) return null;

  const normalized = normalizeRoleLookup(roleValue);

  return (
    roles.find((item) => normalizeRoleLookup(item.key) === normalized)
    || roles.find((item) => normalizeRoleLookup(item.id) === normalized)
    || roles.find((item) => normalizeRoleLookup(item.label) === normalized)
    || null
  );
}

/**
 * Build the permissions array to persist from Access toggles.
 * Preserves Theme (and other non-Access keys) from the previous role record.
 */
export function permissionsFromSet(permSet, previousPermissions = []) {
  const next = MANAGED_PERMISSION_KEYS.filter((key) => permSet.has(key));
  const managed = new Set(MANAGED_PERMISSION_KEYS);

  for (const key of normalizePermissionList(previousPermissions)) {
    if (PRESERVED_PERMISSION_KEYS.has(key)) {
      const normalized = key === 'company' ? 'theme' : key;
      if (!next.includes(normalized)) next.push(normalized);
      continue;
    }
    if (!managed.has(key) && !['users', 'access', 'staff', 'service', 'appointment', 'pos', 'transact', 'chat', 'chats'].includes(key)) {
      if (!next.includes(key)) next.push(key);
    }
  }

  return next;
}

const FALLBACK_PERMISSIONS_BY_KEY = {
  admin: ['theme', 'user', 'services', 'appointments', 'messages'],
  doctor: ['appointments', 'messages'],
  staff: [],
  customer: [],
};

/** Resolve permission keys for a user's role key against loaded role records */
export function resolvePermissionsForRoleKey(roleKey, roles = []) {
  const role = findRoleForUser(roleKey, roles);
  if (role) {
    const perms = getEffectivePermissions(role);
    if (perms.size > 0) {
      return perms;
    }
  }

  const normalized = normalizeRoleLookup(roleKey);
  const fallback = FALLBACK_PERMISSIONS_BY_KEY[normalized];
  if (fallback) {
    return new Set(fallback);
  }

  return new Set(FALLBACK_PERMISSIONS_BY_KEY.staff);
}

export async function fetchRoles() {
  const json = await apiRequest(ROLES_URL, { method: 'GET' });
  return json.data ?? [];
}

export async function fetchRole(id) {
  const json = await apiRequest(`${ROLES_URL}/${id}`, { method: 'GET' });
  return json.data ?? null;
}

export async function createRole(payload) {
  const json = await apiRequest(ROLES_URL, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return json.data;
}

export async function updateRole(id, payload) {
  const json = await apiRequest(`${ROLES_URL}/${id}`, {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
  return json.data;
}

export async function deleteRole(id) {
  return apiRequest(`${ROLES_URL}/${id}`, { method: 'DELETE' });
}

export function formatRoleLabel(role) {
  if (!role) return '';
  return role.label || role.key || '';
}

export const emptyRoleForm = {
  name: '',
};
