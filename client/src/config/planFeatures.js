/**
 * DrewStack plan limitation names used by Cosmetic Reservation System.
 * Keep names stable — they must match DrewStack plan limitation labels.
 * @see LICENSE_PLAN_FEATURES.md
 */

export const PLAN_FEATURES = {
  LANDING_PAGE: 'Landing Page',
  DOWNLOAD_APP: 'Download App',
  THEME_SETTINGS: 'Theme Settings',
  ACCESS_RIGHTS: 'Access Rights',
  LEGALITY: 'Legality',
  LICENSING_UI: 'Licensing UI',
  CUSTOMER_CHAT: 'Customer Chat',
  STAFF_ACCOUNTS: 'Staff Accounts',
  PRODUCT_LIMIT: 'Product Limit',
  STORAGE_MB: 'Storage MB',
};

/** Dashboard paths gated by plan limitations (in addition to roles/permissions). */
export const PLAN_FEATURE_DASHBOARD_PATHS = {
  '/dashboard/theme': PLAN_FEATURES.THEME_SETTINGS,
  '/dashboard/legality': PLAN_FEATURES.LEGALITY,
  '/dashboard/access': PLAN_FEATURES.ACCESS_RIGHTS,
  '/dashboard/licensing': PLAN_FEATURES.LICENSING_UI,
  '/dashboard/messages': PLAN_FEATURES.CUSTOMER_CHAT,
};

export function getPlanFeatureForDashboardPath(pathname) {
  const path = String(pathname || '');
  const entries = Object.entries(PLAN_FEATURE_DASHBOARD_PATHS);
  for (const [prefix, feature] of entries) {
    if (path === prefix || path.startsWith(`${prefix}/`)) {
      return feature;
    }
  }
  return null;
}
