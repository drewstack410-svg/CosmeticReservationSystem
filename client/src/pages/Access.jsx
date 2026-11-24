import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Avatar,
  Box,
  Chip,
  Divider,
  IconButton,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Paper,
  Stack,
  Switch,
  Tooltip,
  Typography,
} from '@mui/material';
import {
  Add,
  AdminPanelSettings,
  ChatBubbleOutline,
  DeleteOutline,
  EditOutlined,
  EventNote,
  Lock,
  MedicalServices,
  People,
} from '@mui/icons-material';
import {
  ROLE_PERMISSIONS,
  ACCESS_HIDDEN_ROLE_KEYS,
  createRole,
  deleteRole,
  fetchRoles,
  formatRoleLabel,
  getEffectivePermissions,
  isSystemRole,
  normalizeRoleLookup,
  permissionsFromSet,
  updateRole,
} from '../api/roles';
import { fetchUser } from '../api/users';
import { useAuth } from '../contexts/AuthContext';
import { usePermissions } from '../contexts/PermissionsContext';
import DeleteRoleDialog from '../components/dialogs/DeleteRoleDialog';
import AccessSkeleton from '../components/skeletons/AccessSkeleton';
import RoleFormDialog from '../components/dialogs/RoleFormDialog';
import { palette } from '../theme/colors';

const PERMISSION_ICONS = {
  user: People,
  services: MedicalServices,
  appointments: EventNote,
  messages: ChatBubbleOutline,
};

function Access() {
  const { currentUser } = useAuth();
  const { refreshPermissions } = usePermissions();
  const [roles, setRoles] = useState([]);
  const [currentUserRole, setCurrentUserRole] = useState(null);
  const [selectedId, setSelectedId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [editingRole, setEditingRole] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);

  const visibleRoles = useMemo(() => {
    let list = roles.filter(
      (role) => !ACCESS_HIDDEN_ROLE_KEYS.has(normalizeRoleLookup(role.key)),
    );

    if (currentUserRole) {
      list = list.filter(
        (role) => role.key !== currentUserRole && role.id !== currentUserRole,
      );
    }

    return list;
  }, [roles, currentUserRole]);

  const selectedRole = useMemo(
    () => visibleRoles.find((role) => role.id === selectedId) ?? null,
    [visibleRoles, selectedId],
  );

  const effectivePermissions = useMemo(
    () => getEffectivePermissions(selectedRole),
    [selectedRole],
  );

  const loadRoles = useCallback(async (options = {}) => {
    const { preserveSelection = true, silent = false } = options;

    if (!silent) {
      setLoading(true);
      setError('');
    }

    try {
      const data = await fetchRoles();
      const list = Array.isArray(data) ? data : [];
      setRoles(list);
      setSelectedId((prev) => {
        if (preserveSelection && prev && list.some((role) => role.id === prev)) {
          return prev;
        }
        return list[0]?.id ?? null;
      });
    } catch (err) {
      if (!silent) {
        setError(err.message || 'Failed to load roles');
      }
    } finally {
      if (!silent) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    loadRoles({ preserveSelection: false });
  }, [loadRoles]);

  useEffect(() => {
    if (!currentUser?.uid) {
      setCurrentUserRole(null);
      return undefined;
    }

    let cancelled = false;

    const loadCurrentUserRole = async () => {
      try {
        const user = await fetchUser(currentUser.uid);
        if (!cancelled) {
          setCurrentUserRole(user?.role ?? null);
        }
      } catch {
        if (!cancelled) {
          setCurrentUserRole(null);
        }
      }
    };

    loadCurrentUserRole();

    return () => {
      cancelled = true;
    };
  }, [currentUser]);

  useEffect(() => {
    if (!visibleRoles.length) {
      setSelectedId(null);
      return;
    }
    if (!selectedId || !visibleRoles.some((role) => role.id === selectedId)) {
      setSelectedId(visibleRoles[0].id);
    }
  }, [visibleRoles, selectedId]);

  const handleAdd = () => {
    setEditingRole(null);
    setFormOpen(true);
    setMessage('');
  };

  const handleEditRole = () => {
    if (!selectedRole) return;
    setEditingRole(selectedRole);
    setFormOpen(true);
    setMessage('');
  };

  const handleFormClose = () => {
    if (saving) return;
    setFormOpen(false);
    setEditingRole(null);
  };

  const handleFormSubmit = async (form) => {
    setSaving(true);
    setError('');
    setMessage('');
    try {
      const name = form.name.trim();

      if (editingRole?.id) {
        await updateRole(editingRole.id, { label: name });
        setMessage('Role updated.');
      } else {
        const created = await createRole({
          label: name,
          permissions: [],
        });
        setSelectedId(created.id);
        setMessage('Role added.');
      }

      setFormOpen(false);
      setEditingRole(null);
      await loadRoles({ silent: true });
    } catch (err) {
      setError(err.message || 'Failed to save role');
    } finally {
      setSaving(false);
    }
  };

  const handlePermissionToggle = async (permissionKey) => {
    if (!selectedRole || saving) return;

    const next = new Set(getEffectivePermissions(selectedRole));
    if (next.has(permissionKey)) {
      next.delete(permissionKey);
    } else {
      next.add(permissionKey);
    }

    setSaving(true);
    setError('');
    setMessage('');
    try {
      const updated = await updateRole(selectedRole.id, {
        permissions: permissionsFromSet(next, selectedRole.permissions),
      });
      setRoles((prev) => prev.map((role) => (role.id === updated.id ? updated : role)));
      setMessage('Permissions saved.');
      await refreshPermissions();
    } catch (err) {
      setError(err.message || 'Failed to update permissions');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget?.id) return;
    setSaving(true);
    setError('');
    setMessage('');
    try {
      await deleteRole(deleteTarget.id);
      setMessage('Role deleted.');
      setDeleteTarget(null);
      await loadRoles({ preserveSelection: false, silent: true });
    } catch (err) {
      setError(err.message || 'Failed to delete role');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Box>
      {(error || message) && (
        <Stack spacing={1} sx={{ mb: 2 }}>
          {error && <Alert severity="error">{error}</Alert>}
          {message && <Alert severity="success">{message}</Alert>}
        </Stack>
      )}

      {loading ? (
        <AccessSkeleton />
      ) : (
      <Box
        sx={{
          display: 'flex',
          flexDirection: { xs: 'column', md: 'row' },
          alignItems: 'flex-start',
          gap: 2,
        }}
      >
        {/* Roles — separate floating panel, sticks while permissions scroll */}
        <Paper
          variant="outlined"
          elevation={0}
          sx={{
            width: { xs: '100%', md: 300 },
            flexShrink: 0,
            alignSelf: { md: 'flex-start' },
            position: { md: 'sticky' },
            top: { md: 24 },
            maxHeight: { md: 'calc(100vh - 48px)' },
            display: 'flex',
            flexDirection: 'column',
            overflow: 'hidden',
            borderColor: palette.border,
            bgcolor: palette.paper,
            borderRadius: 2,
            boxShadow: '0 8px 24px rgba(15, 23, 42, 0.08)',
          }}
        >
          <Stack
            direction="row"
            alignItems="center"
            justifyContent="space-between"
            sx={{ px: 2, py: 1.75, borderBottom: `1px solid ${palette.border}` }}
          >
            <Typography variant="subtitle1" fontWeight={700}>
              Roles
            </Typography>
            <Tooltip title="Add role">
              <IconButton size="small" onClick={handleAdd} disabled={loading || saving}>
                <Add fontSize="small" />
              </IconButton>
            </Tooltip>
          </Stack>

          <List
            dense
            disablePadding
            sx={{
              flex: 1,
              overflow: 'auto',
              py: 1,
              px: 1,
              minHeight: 0,
            }}
          >
            {visibleRoles.length === 0 ? (
              <Typography variant="body2" color="text.secondary" sx={{ px: 2, py: 2 }}>
                {roles.length === 0
                  ? 'No roles yet. Click + to add one.'
                  : 'No other roles to manage.'}
              </Typography>
            ) : (
              visibleRoles.map((role) => {
                const isSelected = role.id === selectedId;
                return (
                  <ListItemButton
                    key={role.id}
                    selected={isSelected}
                    onClick={() => setSelectedId(role.id)}
                    sx={{
                      borderRadius: 2,
                      mb: 0.5,
                      py: 1.25,
                      '&.Mui-selected': {
                        bgcolor: palette.navHover,
                        '&:hover': { bgcolor: palette.navHover },
                      },
                    }}
                  >
                    <ListItemIcon sx={{ minWidth: 44 }}>
                      <Avatar
                        sx={{
                          width: 36,
                          height: 36,
                          bgcolor: isSelected ? 'primary.main' : palette.backgroundAlt,
                          color: isSelected ? 'primary.contrastText' : 'primary.main',
                        }}
                      >
                        <AdminPanelSettings sx={{ fontSize: 20 }} />
                      </Avatar>
                    </ListItemIcon>
                    <ListItemText
                      primary={formatRoleLabel(role)}
                      primaryTypographyProps={{
                        fontWeight: 700,
                        fontSize: '0.9375rem',
                        color: 'primary.main',
                        lineHeight: 1.3,
                      }}
                    />
                    {isSystemRole(role) && (
                      <Chip
                        label="System"
                        size="small"
                        variant="outlined"
                        sx={{
                          height: 22,
                          fontSize: '0.6875rem',
                          color: 'text.secondary',
                          borderColor: palette.border,
                        }}
                      />
                    )}
                  </ListItemButton>
                );
              })
            )}
          </List>
        </Paper>

        {/* Permissions — scrolls with the page */}
        <Paper
          variant="outlined"
          elevation={0}
          sx={{
            flex: 1,
            minWidth: 0,
            display: 'flex',
            flexDirection: 'column',
            borderColor: palette.border,
            bgcolor: palette.paper,
            borderRadius: 2,
          }}
        >
          {!selectedRole ? (
            <Box
              sx={{
                flex: 1,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                p: 4,
              }}
            >
              <Typography variant="body2" color="text.secondary">
                Select a role to configure its access.
              </Typography>
            </Box>
          ) : (
            <>
              <Box sx={{ px: 3, pt: 3, pb: 2 }}>
                <Stack
                  direction="row"
                  alignItems="flex-start"
                  justifyContent="space-between"
                  spacing={1}
                >
                  <Box>
                    <Typography variant="h5" fontWeight={700} gutterBottom>
                      {formatRoleLabel(selectedRole)}
                    </Typography>
                    <Typography variant="body2" color="text.secondary">
                      Choose which sidebar menus this role can open. Home is always available.
                    </Typography>
                  </Box>
                  <Stack direction="row" spacing={0.5}>
                    <Tooltip title="Edit role name">
                      <IconButton size="small" onClick={handleEditRole} disabled={saving}>
                        <EditOutlined fontSize="small" />
                      </IconButton>
                    </Tooltip>
                    {!isSystemRole(selectedRole) && (
                      <Tooltip title="Delete role">
                        <IconButton
                          size="small"
                          color="error"
                          onClick={() => setDeleteTarget(selectedRole)}
                          disabled={saving}
                        >
                          <DeleteOutline fontSize="small" />
                        </IconButton>
                      </Tooltip>
                    )}
                  </Stack>
                </Stack>
              </Box>

              <Divider />

              <List disablePadding>
                {ROLE_PERMISSIONS.map((permission, index) => {
                  const Icon = PERMISSION_ICONS[permission.key] || Lock;
                  const enabled = effectivePermissions.has(permission.key);

                  return (
                    <Box key={permission.key}>
                      <Stack
                        direction="row"
                        alignItems="center"
                        spacing={2}
                        sx={{ px: 3, py: 2 }}
                      >
                        <Avatar
                          variant="rounded"
                          sx={{
                            width: 40,
                            height: 40,
                            bgcolor: palette.backgroundAlt,
                            color: 'primary.main',
                            borderRadius: 2,
                          }}
                        >
                          <Icon sx={{ fontSize: 22 }} />
                        </Avatar>
                        <Box sx={{ flex: 1, minWidth: 0 }}>
                          <Typography
                            variant="subtitle1"
                            fontWeight={700}
                            color="primary.main"
                            lineHeight={1.3}
                          >
                            {permission.label}
                          </Typography>
                          <Typography variant="body2" color="text.secondary">
                            {permission.description}
                          </Typography>
                        </Box>
                        <Switch
                          checked={enabled}
                          onChange={() => handlePermissionToggle(permission.key)}
                          disabled={saving}
                          color="primary"
                        />
                      </Stack>
                      {index < ROLE_PERMISSIONS.length - 1 && <Divider />}
                    </Box>
                  );
                })}
              </List>
            </>
          )}
        </Paper>
      </Box>
      )}

      <RoleFormDialog
        open={formOpen}
        initialValues={editingRole}
        onClose={handleFormClose}
        onSubmit={handleFormSubmit}
        saving={saving}
      />

      <DeleteRoleDialog
        open={Boolean(deleteTarget)}
        role={deleteTarget}
        onClose={() => !saving && setDeleteTarget(null)}
        onConfirm={handleDeleteConfirm}
        deleting={saving}
      />
    </Box>
  );
}

export default Access;
