import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import PropTypes from 'prop-types';
import { fetchRoles, resolvePermissionsForRoleKey } from '../api/roles';
import { fetchUser } from '../api/users';
import { useAuth } from './AuthContext';

const PermissionsContext = createContext(null);

export function usePermissions() {
  const context = useContext(PermissionsContext);
  if (!context) {
    throw new Error('usePermissions must be used within a PermissionsProvider');
  }
  return context;
}

export function PermissionsProvider({ children }) {
  const { currentUser } = useAuth();
  const [permissionKeys, setPermissionKeys] = useState([]);
  const [roleKey, setRoleKey] = useState('');
  const [loading, setLoading] = useState(true);

  const permissions = useMemo(() => new Set(permissionKeys), [permissionKeys]);

  const loadPermissions = useCallback(async ({ silent = false } = {}) => {
    if (!currentUser?.uid) {
      setPermissionKeys([]);
      setRoleKey('');
      setLoading(false);
      return;
    }

    if (!silent) {
      setLoading(true);
    }

    try {
      const [user, roles] = await Promise.all([
        fetchUser(currentUser.uid),
        fetchRoles(),
      ]);
      const userRoleKey = user?.role || 'staff';
      const resolved = resolvePermissionsForRoleKey(userRoleKey, roles);
      setRoleKey(userRoleKey);
      setPermissionKeys([...resolved]);
    } catch (error) {
      console.error('Failed to load user permissions:', error);
      setPermissionKeys([...resolvePermissionsForRoleKey('staff')]);
      setRoleKey('staff');
    } finally {
      if (!silent) {
        setLoading(false);
      }
    }
  }, [currentUser]);

  useEffect(() => {
    loadPermissions();
  }, [loadPermissions]);

  const refreshPermissions = useCallback(
    () => loadPermissions({ silent: true }),
    [loadPermissions],
  );

  const hasPermission = useCallback(
    (key) => permissions.has(key),
    [permissions],
  );

  const hasAnyPermission = useCallback(
    (keys) => keys.some((key) => permissions.has(key)),
    [permissions],
  );

  const value = useMemo(
    () => ({
      permissions,
      permissionKeys,
      roleKey,
      loading,
      hasPermission,
      hasAnyPermission,
      refreshPermissions,
    }),
    [permissions, permissionKeys, roleKey, loading, hasPermission, hasAnyPermission, refreshPermissions],
  );

  return (
    <PermissionsContext.Provider value={value}>
      {children}
    </PermissionsContext.Provider>
  );
}

PermissionsProvider.propTypes = {
  children: PropTypes.node.isRequired,
};
