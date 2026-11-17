import { fetchUser } from '../api/users';
import { isCustomerRole } from '../api/roles';

/**
 * Resolve the app user profile for the signed-in Firebase user.
 */
export async function resolveAppUser(firebaseUser) {
  if (!firebaseUser?.uid) return null;
  try {
    return await fetchUser(firebaseUser.uid);
  } catch {
    return null;
  }
}

/** Post-login / session home path by role. */
export function getHomePathForRole(role) {
  return isCustomerRole(role) ? '/dashboard' : '/dashboard';
}
