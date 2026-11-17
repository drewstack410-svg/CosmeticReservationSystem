import {
  canAccessAnalytics,
  canManageTransactions,
  hasAppointmentsAccess,
  hasMessagesAccess,
  hasServicesAccess,
  hasThemeAccess,
  hasUserAccess,
  isCustomerRole,
} from '../api/roles';
import { isPlanFeatureEnabled } from '../api/license';
import { getPlanFeatureForDashboardPath } from '../config/planFeatures';

const CAPSTONE_HIDDEN_NAV_PATHS = new Set([
  '/dashboard/theme',
  '/dashboard/legality',
  '/dashboard/access',
]);

export function filterNavItemsForCapstone(items, isCapstone = false) {
  const scoped = items
    .filter((item) => isCapstone || !item.capstoneOnly)
    .map((item) => {
      if (!item.children) return item;
      const children = item.children.filter((child) => isCapstone || !child.capstoneOnly);
      return children.length > 0 ? { ...item, children } : null;
    })
    .filter(Boolean);

  if (!isCapstone) return scoped;

  return scoped
    .filter((item) => !item.path || !CAPSTONE_HIDDEN_NAV_PATHS.has(item.path))
    .map((item) => {
      if (!item.children) return item;

      const children = item.children.filter(
        (child) => !CAPSTONE_HIDDEN_NAV_PATHS.has(child.path),
      );

      return children.length > 0 ? { ...item, children } : null;
    })
    .filter(Boolean);
}

/**
 * Hide dashboard nav entries gated by DrewStack plan limitations.
 * Capstone / missing profile → no plan filtering.
 */
export function filterNavItemsByPlanFeatures(items, licenseProfile, { isCapstone = false } = {}) {
  if (isCapstone || !licenseProfile) return items;

  const pathAllowed = (path) => {
    const feature = getPlanFeatureForDashboardPath(path);
    if (!feature) return true;
    return isPlanFeatureEnabled(licenseProfile, feature);
  };

  return items
    .map((item) => {
      if (item.children) {
        const children = item.children.filter((child) => pathAllowed(child.path));
        if (children.length === 0) return null;
        return { ...item, children };
      }
      if (item.path && !pathAllowed(item.path)) return null;
      return item;
    })
    .filter(Boolean);
}

export function filterNavItemsByPermissions(items, permissions, roleKey = '') {
  const has = (key) => permissions.has(key);

  return items
    .map((item) => {
      if ((item.capstoneOnly || item.staffOnly) && isCustomerRole(roleKey)) {
        return null;
      }

      if (item.analyticsOnly && !canAccessAnalytics(roleKey)) {
        return null;
      }

      if (item.always) {
        return item;
      }

      if (item.children) {
        if (item.permission === 'user' && !hasUserAccess(permissions)) {
          return null;
        }
        if (item.permission && item.permission !== 'user' && !has(item.permission)) {
          return null;
        }
        return { ...item, children: item.children };
      }

      if (item.permission === 'user') {
        return hasUserAccess(permissions) ? item : null;
      }

      if (item.permission === 'theme') {
        return hasThemeAccess(permissions) ? item : null;
      }

      if (item.permission === 'services') {
        return hasServicesAccess(permissions) ? item : null;
      }

      if (item.permission === 'appointments') {
        return hasAppointmentsAccess(permissions) ? item : null;
      }

      if (item.permission === 'pos') {
        return canManageTransactions(roleKey) ? item : null;
      }

      if (item.permission === 'messages') {
        return hasMessagesAccess(permissions) ? item : null;
      }

      if (item.permission) {
        return has(item.permission) ? item : null;
      }

      return item;
    })
    .filter(Boolean);
}

export function canAccessDashboardPath(pathname, permissions, currentUserId = null, roleKey = '', isCapstone = false, licenseProfile = null) {
  if (isCapstone) {
    if (
      pathname.startsWith('/dashboard/theme')
      || pathname.startsWith('/dashboard/legality')
      || pathname === '/dashboard/access'
      || pathname.startsWith('/dashboard/licensing')
    ) {
      return false;
    }
  }

  if (!isCapstone && licenseProfile) {
    const planFeature = getPlanFeatureForDashboardPath(pathname);
    if (planFeature && !isPlanFeatureEnabled(licenseProfile, planFeature)) {
      return false;
    }
  }

  if (pathname.startsWith('/dashboard/licensing')) {
    return !isCustomerRole(roleKey);
  }

  if (pathname.startsWith('/dashboard/appointments')) {
    return hasAppointmentsAccess(permissions);
  }

  if (pathname.startsWith('/dashboard/pos') || pathname.startsWith('/dashboard/transact')) {
    return canManageTransactions(roleKey);
  }

  if (pathname.startsWith('/dashboard/messages')) {
    return hasMessagesAccess(permissions);
  }

  if (
    pathname.startsWith('/dashboard/analytics')
    || pathname.startsWith('/dashboard/reports')
  ) {
    return canAccessAnalytics(roleKey);
  }

  if (
    pathname === '/dashboard'
    || pathname === '/dashboard/'
  ) {
    return true;
  }

  if (pathname.startsWith('/dashboard/theme')) {
    return hasThemeAccess(permissions);
  }

  if (pathname.startsWith('/dashboard/services')) {
    return hasServicesAccess(permissions);
  }

  if (pathname.startsWith('/dashboard/settings')
    || pathname.startsWith('/dashboard/legality')) {
    return hasThemeAccess(permissions);
  }

  if (
    pathname === '/dashboard/access'
    || pathname === '/dashboard/staffs'
    || pathname.startsWith('/dashboard/staffs/')
    || pathname === '/dashboard/customers'
    || pathname.startsWith('/dashboard/customers/')
  ) {
    if (currentUserId) {
      if (pathname.startsWith('/dashboard/staffs/')) {
        const memberId = pathname.slice('/dashboard/staffs/'.length).split('/')[0];
        if (memberId === currentUserId) {
          return true;
        }
      }
      if (pathname.startsWith('/dashboard/customers/')) {
        const customerId = pathname.slice('/dashboard/customers/'.length).split('/')[0];
        if (customerId === currentUserId) {
          return true;
        }
      }
    }
    return hasUserAccess(permissions);
  }

  return true;
}

export function getDefaultDashboardPath() {
  return '/dashboard';
}
