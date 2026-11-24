import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Alert,
  Avatar,
  Box,
  Button,
  Chip,
  IconButton,
  InputAdornment,
  MenuItem,
  Paper,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import { useTheme } from '@mui/material/styles';
import useMediaQuery from '@mui/material/useMediaQuery';
import { Add, ArchiveOutlined, Edit, EventAvailableOutlined, ExpandMore, FilterList, Search, UnarchiveOutlined } from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import {
  archiveUser,
  createUser,
  CUSTOMER_ROLE_KEY,
  fetchUser,
  fetchUsers,
  formatMemberRoleLabel,
  formatUserName,
  isDoctorRole,
  isUserArchived,
  unarchiveUser,
  updateUser,
} from '../api/users';
import { uploadUserPhoto } from '../services/userPhotoUpload';
import { fetchRoles, formatRoleLabel } from '../api/roles';
import { useAuth } from '../contexts/AuthContext';
import { useLicense } from '../contexts/LicenseContext';
import { useCapstone } from '../config/capstone';
import { getStaffAccountsLimit } from '../api/license';
import BulkDeleteDialog from '../components/dialogs/BulkDeleteDialog';
import ResponsiveTableCards from '../components/cards/ResponsiveTableCards';
import StaffCard from '../components/cards/StaffCard';
import StaffsSkeleton from '../components/skeletons/StaffsSkeleton';
import UserFormDialog from '../components/dialogs/UserFormDialog';
import DoctorAvailabilityDialog from '../components/dialogs/DoctorAvailabilityDialog';
import { palette } from '../theme/colors';

function Staffs() {
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const { licenseProfile } = useLicense();
  const { isCapstone } = useCapstone();
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const [users, setUsers] = useState([]);
  const [roles, setRoles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [selectedIds, setSelectedIds] = useState(() => new Set());
  const [archiveIds, setArchiveIds] = useState([]);
  const [archiving, setArchiving] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('active');
  const [availabilityUser, setAvailabilityUser] = useState(null);
  const [savingAvailability, setSavingAvailability] = useState(false);

  const loadUsers = useCallback(async ({ silent = false } = {}) => {
    if (!silent) {
      setLoading(true);
      setError('');
    }

    try {
      const [usersData, rolesData] = await Promise.all([fetchUsers(), fetchRoles()]);
      setUsers(Array.isArray(usersData) ? usersData : []);
      setRoles(Array.isArray(rolesData) ? rolesData : []);
    } catch (err) {
      if (!silent) {
        setError(err.message || 'Failed to load users');
      }
    } finally {
      if (!silent) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const visibleUsers = useMemo(() => {
    if (!currentUser) return users;

    const currentUid = currentUser.uid;
    const currentEmail = currentUser.email?.toLowerCase();

    return users.filter((user) => {
      if ((user.role || 'staff') === CUSTOMER_ROLE_KEY) {
        return false;
      }
      if (currentUid && (user.id === currentUid || user.uid === currentUid)) {
        return false;
      }
      if (currentEmail && user.email?.toLowerCase() === currentEmail) {
        return false;
      }
      const archived = isUserArchived(user);
      if (statusFilter === 'archived') return archived;
      return !archived;
    });
  }, [users, currentUser, statusFilter]);

  const roleLabelByKey = useMemo(
    () => Object.fromEntries(roles.map((role) => [role.key, formatRoleLabel(role)])),
    [roles],
  );

  const staffRoles = useMemo(
    () => roles.filter((role) => role.key !== CUSTOMER_ROLE_KEY),
    [roles],
  );

  const filteredUsers = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return visibleUsers.filter((user) => {
      if (roleFilter && (user.role || 'staff') !== roleFilter) {
        return false;
      }

      if (!query) return true;

      const name = formatUserName(user).toLowerCase();
      const email = (user.email || '').toLowerCase();
      return name.includes(query) || email.includes(query);
    });
  }, [visibleUsers, searchQuery, roleFilter]);

  const hasActiveFilters = Boolean(searchQuery.trim() || roleFilter || statusFilter !== 'active');
  const hasSecondaryFilters = Boolean(roleFilter || statusFilter !== 'active');
  const selectedCount = selectedIds.size;
  const viewingArchived = statusFilter === 'archived';

  useEffect(() => {
    setSelectedIds((prev) => {
      const validIds = new Set(filteredUsers.map((user) => user.id));
      const next = new Set([...prev].filter((id) => validIds.has(id)));
      return next.size === prev.size ? prev : next;
    });
  }, [filteredUsers]);

  const handleToggleSelect = useCallback((user) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(user.id)) {
        next.delete(user.id);
      } else {
        next.add(user.id);
      }
      return next;
    });
  }, []);

  const handleToggleSelectAll = useCallback(() => {
    setSelectedIds((prev) => {
      const allIds = filteredUsers.map((user) => user.id);
      const allSelected = allIds.length > 0 && allIds.every((id) => prev.has(id));
      return allSelected ? new Set() : new Set(allIds);
    });
  }, [filteredUsers]);

  const handleClearFilters = () => {
    setSearchQuery('');
    setRoleFilter('');
    setStatusFilter('active');
  };

  const staffCount = useMemo(
    () => users.filter((user) => (user.role || 'staff') !== CUSTOMER_ROLE_KEY && !isUserArchived(user)).length,
    [users],
  );
  const staffLimit = isCapstone ? null : getStaffAccountsLimit(licenseProfile);
  const atStaffLimit = staffLimit != null && staffCount >= staffLimit;

  const handleAdd = () => {
    if (atStaffLimit) {
      setError(`Staff account limit reached (${staffLimit}). Upgrade your plan to add more.`);
      return;
    }
    setEditingUser(null);
    setFormOpen(true);
    setMessage('');
  };

  const handleEdit = useCallback((user) => {
    setEditingUser(user);
    setFormOpen(true);
    setMessage('');
  }, []);

  const handleOpenAvailability = useCallback(async (user) => {
    setMessage('');
    setAvailabilityUser(user);
    // Load latest saved availability so the dialog shows what is currently on the calendar.
    try {
      const fresh = await fetchUser(user.id);
      if (fresh) {
        setAvailabilityUser(fresh);
        setUsers((current) => current.map((row) => (
          row.id === fresh.id ? { ...row, ...fresh } : row
        )));
      }
    } catch {
      // Keep list copy if refresh fails.
    }
  }, []);

  const handleSaveAvailability = async (availability) => {
    if (!availabilityUser?.id) return;
    setSavingAvailability(true);
    setError('');
    try {
      const updated = await updateUser(availabilityUser.id, { availability });
      const nextUser = updated
        ? { ...availabilityUser, ...updated, availability }
        : { ...availabilityUser, availability };
      setUsers((current) => current.map((row) => (
        row.id === nextUser.id ? { ...row, ...nextUser } : row
      )));
      setMessage(`Availability updated for ${formatUserName(nextUser)}. Calendar will use the new schedule.`);
      setAvailabilityUser(null);
      await loadUsers({ silent: true });
    } catch (err) {
      throw err;
    } finally {
      setSavingAvailability(false);
    }
  };

  const handleOpenProfile = useCallback((user) => {
    navigate(`/dashboard/staffs/${user.id}`);
  }, [navigate]);

  const handleFormClose = () => {
    if (saving) return;
    setFormOpen(false);
    setEditingUser(null);
  };

  const handleFormSubmit = async (form) => {
    setSaving(true);
    setError('');
    setMessage('');
    try {
      const payload = {
        firstName: form.firstName.trim(),
        middleName: form.middleName.trim(),
        lastName: form.lastName.trim(),
        email: form.email.trim(),
        role: form.role,
        specialties: isDoctorRole(form.role)
          ? form.specialties.map((item) => item.trim()).filter(Boolean)
          : [],
        displayName: [form.firstName, form.lastName].filter(Boolean).join(' ').trim(),
        showOnLandingPage: Boolean(form.showOnLandingPage),
        landingDescription: form.landingDescription.trim(),
      };

      if (editingUser?.id) {
        const updatePayload = { ...payload };
        if (form.photoFile) {
          updatePayload.photoURL = await uploadUserPhoto(form.photoFile, editingUser.id);
        }

        await updateUser(editingUser.id, updatePayload);
        setMessage('Member updated.');
      } else {
        if (staffLimit != null && staffCount >= staffLimit) {
          setError(`Staff account limit reached (${staffLimit}). Upgrade your plan to add more.`);
          return;
        }
        const created = await createUser({
          ...payload,
          ...(isCapstone && isDoctorRole(form.role) ? {} : { password: form.password }),
        });

        if (form.photoFile) {
          const photoURL = await uploadUserPhoto(form.photoFile, created.id);
          await updateUser(created.id, { photoURL });
        }

        setMessage('Member added.');
      }

      setFormOpen(false);
      setEditingUser(null);
      await loadUsers({ silent: true });
    } catch (err) {
      setError(err.message || 'Failed to save user');
    } finally {
      setSaving(false);
    }
  };

  const handleBulkArchiveConfirm = async () => {
    if (!archiveIds.length) return;

    setArchiving(true);
    setError('');
    setMessage('');
    try {
      if (viewingArchived) {
        const restored = await Promise.all(archiveIds.map((id) => unarchiveUser(id)));
        const byId = new Map(
          restored.filter(Boolean).map((user) => [user.id, { ...user, archived: false, archivedAt: null }]),
        );
        setUsers((current) => current.map((user) => (
          byId.has(user.id)
            ? { ...user, ...byId.get(user.id) }
            : archiveIds.includes(user.id)
              ? { ...user, archived: false, archivedAt: null }
              : user
        )));
        setMessage(`${archiveIds.length} member${archiveIds.length === 1 ? '' : 's'} restored.`);
      } else {
        const archivedRows = await Promise.all(archiveIds.map((id) => archiveUser(id)));
        const byId = new Map(
          archivedRows.filter(Boolean).map((user) => [user.id, { ...user, archived: true }]),
        );
        setUsers((current) => current.map((user) => (
          byId.has(user.id)
            ? { ...user, ...byId.get(user.id), archived: true }
            : archiveIds.includes(user.id)
              ? { ...user, archived: true, archivedAt: new Date().toISOString() }
              : user
        )));
        setMessage(`${archiveIds.length} member${archiveIds.length === 1 ? '' : 's'} archived.`);
      }
      setSelectedIds((prev) => {
        const next = new Set(prev);
        archiveIds.forEach((id) => next.delete(id));
        return next;
      });
      setArchiveIds([]);
      // Delayed refresh so Firestore consistency does not overwrite the local archived flags.
      window.setTimeout(() => {
        loadUsers({ silent: true });
      }, 400);
    } catch (err) {
      setError(err.message || (viewingArchived ? 'Failed to restore members' : 'Failed to archive members'));
    } finally {
      setArchiving(false);
    }
  };

  const handleRequestArchive = useCallback((ids) => {
    const nextIds = Array.isArray(ids) ? ids.filter(Boolean) : [];
    if (!nextIds.length) return;
    setArchiveIds(nextIds);
  }, []);

  const renderRowActions = useCallback((user) => (
    <Stack direction="row" spacing={0.25} justifyContent="flex-end">
      {!viewingArchived && isDoctorRole(user.role) && (
        <Tooltip title="Set availability">
          <IconButton
            size="small"
            aria-label="Set availability"
            color="primary"
            onClick={(event) => {
              event.stopPropagation();
              handleOpenAvailability(user);
            }}
          >
            <EventAvailableOutlined fontSize="small" />
          </IconButton>
        </Tooltip>
      )}
      <Tooltip title={viewingArchived ? 'Restore' : 'Archive'}>
        <IconButton
          size="small"
          aria-label={viewingArchived ? 'Restore member' : 'Archive member'}
          color={viewingArchived ? 'primary' : 'warning'}
          onClick={(event) => {
            event.stopPropagation();
            handleRequestArchive([user.id]);
          }}
        >
          {viewingArchived
            ? <UnarchiveOutlined fontSize="small" />
            : <ArchiveOutlined fontSize="small" />}
        </IconButton>
      </Tooltip>
      {!viewingArchived && (
        <Tooltip title="Edit">
          <IconButton
            size="small"
            aria-label="Edit member"
            onClick={(event) => {
              event.stopPropagation();
              handleEdit(user);
            }}
          >
            <Edit fontSize="small" />
          </IconButton>
        </Tooltip>
      )}
    </Stack>
  ), [handleEdit, handleOpenAvailability, handleRequestArchive, viewingArchived]);

  const getRoleLabel = useCallback(
    (user) => formatMemberRoleLabel(user, roleLabelByKey),
    [roleLabelByKey],
  );

  const staffColumns = useMemo(() => [
    {
      id: 'name',
      label: 'Name',
      render: (user) => (
        <Stack direction="row" spacing={1.5} alignItems="center">
          <Avatar
            src={user.photoURL || undefined}
            sx={{
              width: 36,
              height: 36,
              bgcolor: palette.backgroundAlt,
              color: 'primary.main',
              fontSize: '0.875rem',
              fontWeight: 700,
            }}
          >
            {formatUserName(user).charAt(0).toUpperCase() || '?'}
          </Avatar>
          <Typography variant="body2" fontWeight={600}>
            {formatUserName(user)}
          </Typography>
        </Stack>
      ),
    },
    {
      id: 'email',
      label: 'Email',
      render: (user) => (
        <Typography variant="body2" color="text.secondary">
          {user.email || '—'}
        </Typography>
      ),
    },
    {
      id: 'role',
      label: 'Role',
      render: (user) => (
        <Chip
          label={getRoleLabel(user)}
          size="small"
          color={user.role === 'admin' ? 'primary' : 'default'}
          sx={{ textTransform: 'capitalize' }}
        />
      ),
    },
  ], [getRoleLabel]);

  const roleFilterField = (
    <TextField
      select
      size="small"
      label="Role"
      value={roleFilter}
      onChange={(event) => setRoleFilter(event.target.value)}
      sx={{ minWidth: { xs: '100%', md: 180 } }}
      fullWidth={isMobile}
    >
      <MenuItem value="">All roles</MenuItem>
      {staffRoles.map((role) => (
        <MenuItem key={role.id} value={role.key}>
          {formatRoleLabel(role)}
        </MenuItem>
      ))}
    </TextField>
  );

  const statusFilterField = (
    <TextField
      select
      size="small"
      label="Status"
      value={statusFilter}
      onChange={(event) => {
        setStatusFilter(event.target.value);
        setSelectedIds(new Set());
      }}
      sx={{ minWidth: { xs: '100%', md: 160 } }}
      fullWidth={isMobile}
    >
      <MenuItem value="active">Active</MenuItem>
      <MenuItem value="archived">Archived</MenuItem>
    </TextField>
  );

  const searchField = (
    <TextField
      size="small"
      placeholder="Search by name or email"
      value={searchQuery}
      onChange={(event) => setSearchQuery(event.target.value)}
      sx={{ flex: 1, minWidth: { md: 220 } }}
      fullWidth={isMobile}
      InputProps={{
        startAdornment: (
          <InputAdornment position="start">
            <Search fontSize="small" color="action" />
          </InputAdornment>
        ),
      }}
    />
  );

  const emptyMessage = visibleUsers.length === 0
    ? (viewingArchived
      ? 'No archived members.'
      : 'No members yet. Click "Add member" to create one.')
    : 'No users match your filters.';

  return (
    <Box>
      {(error || message || staffLimit != null) && (
        <Stack spacing={1} sx={{ mb: 2 }}>
          {error && <Alert severity="error">{error}</Alert>}
          {message && <Alert severity="success">{message}</Alert>}
          {staffLimit != null ? (
            <Alert severity={atStaffLimit ? 'warning' : 'info'}>
              Staff accounts: {staffCount} / {staffLimit}
              {atStaffLimit ? ' — limit reached for this plan.' : ''}
            </Alert>
          ) : null}
        </Stack>
      )}

      {loading ? (
        <StaffsSkeleton />
      ) : (
        <>
          <Paper
            variant="outlined"
            sx={{
              p: 2,
              mb: 2,
              borderColor: palette.border,
              bgcolor: palette.paper,
              borderRadius: 2,
            }}
          >
            <Stack
              direction={{ xs: 'column', sm: 'row' }}
              spacing={1.5}
              alignItems={{ sm: 'center' }}
              justifyContent="space-between"
              sx={{ mb: 2 }}
            >
              <Box>
                <Typography variant="h6" fontWeight={600}>
                  Members
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {viewingArchived
                    ? (isMobile
                      ? 'Use Restore on a card, select several to restore in bulk, or tap a card to open the profile.'
                      : 'Use Restore in Actions, select rows for bulk restore, or click a row to open the profile.')
                    : (isMobile
                      ? 'Use Archive on a card, select several to archive in bulk, Edit, or tap a card to open the profile.'
                      : 'Use Set availability (doctors), Archive, or Edit in Actions; select rows for bulk archive, or click a row to open the profile.')}
                </Typography>
              </Box>
              <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
                {selectedCount > 0 && (
                  <Button
                    size="small"
                    variant="outlined"
                    color={viewingArchived ? 'primary' : 'warning'}
                    startIcon={viewingArchived ? <UnarchiveOutlined /> : <ArchiveOutlined />}
                    onClick={() => handleRequestArchive([...selectedIds])}
                  >
                    {viewingArchived ? `Restore (${selectedCount})` : `Archive (${selectedCount})`}
                  </Button>
                )}
                <Chip
                  label={`${filteredUsers.length} ${viewingArchived ? 'archived' : 'members'}`}
                  size="small"
                  variant="outlined"
                  sx={{ borderColor: palette.border }}
                />
                {!viewingArchived && (
                  <Button
                    size="small"
                    variant="contained"
                    startIcon={<Add />}
                    onClick={handleAdd}
                    disabled={atStaffLimit}
                  >
                    Add member
                  </Button>
                )}
              </Stack>
            </Stack>

            {isMobile ? (
              <Stack spacing={1.5}>
                {searchField}
                <Accordion
                  disableGutters
                  elevation={0}
                  sx={{
                    border: `1px solid ${palette.border}`,
                    borderRadius: 2,
                    bgcolor: palette.paper,
                    '&::before': { display: 'none' },
                  }}
                >
                  <AccordionSummary
                    expandIcon={<ExpandMore />}
                    sx={{
                      minHeight: 48,
                      px: 1.5,
                      '& .MuiAccordionSummary-content': { my: 1 },
                    }}
                  >
                    <Stack direction="row" spacing={1} alignItems="center">
                      <FilterList fontSize="small" color="action" />
                      <Typography variant="body2" fontWeight={600}>
                        Filters
                      </Typography>
                      {hasSecondaryFilters && (
                        <Chip label="Active" size="small" color="primary" />
                      )}
                    </Stack>
                  </AccordionSummary>
                  <AccordionDetails sx={{ px: 1.5, pt: 0, pb: 2 }}>
                    <Stack spacing={1.5}>
                      {statusFilterField}
                      {roleFilterField}
                      {hasActiveFilters && (
                        <Button size="small" onClick={handleClearFilters} sx={{ alignSelf: 'flex-start' }}>
                          Clear filters
                        </Button>
                      )}
                    </Stack>
                  </AccordionDetails>
                </Accordion>
              </Stack>
            ) : (
              <Stack
                direction="row"
                spacing={1.5}
                alignItems="center"
                flexWrap="wrap"
                useFlexGap
              >
                {searchField}
                {statusFilterField}
                {roleFilterField}
                {hasActiveFilters && (
                  <Button size="small" onClick={handleClearFilters} sx={{ flexShrink: 0 }}>
                    Clear filters
                  </Button>
                )}
              </Stack>
            )}
          </Paper>

          <ResponsiveTableCards
            items={filteredUsers}
            getRowKey={(user) => user.id}
            columns={staffColumns}
            renderCard={(user) => (
              <StaffCard
                user={user}
                roleLabel={getRoleLabel(user)}
                onClick={() => handleOpenProfile(user)}
              />
            )}
            emptyMessage={emptyMessage}
            onItemClick={handleOpenProfile}
            selectedIds={selectedIds}
            onToggleSelect={handleToggleSelect}
            onToggleSelectAll={handleToggleSelectAll}
            renderActions={renderRowActions}
          />
        </>
      )}

      <UserFormDialog
        open={formOpen}
        initialValues={editingUser}
        onClose={handleFormClose}
        onSubmit={handleFormSubmit}
        onSetAvailability={(user) => {
          setFormOpen(false);
          setEditingUser(null);
          handleOpenAvailability(user);
        }}
        saving={saving}
        roles={roles}
      />

      <DoctorAvailabilityDialog
        open={Boolean(availabilityUser)}
        user={availabilityUser}
        saving={savingAvailability}
        onClose={() => !savingAvailability && setAvailabilityUser(null)}
        onSave={handleSaveAvailability}
      />

      <BulkDeleteDialog
        open={archiveIds.length > 0}
        count={archiveIds.length}
        entityLabel="member"
        mode={viewingArchived ? 'restore' : 'archive'}
        onClose={() => !archiving && setArchiveIds([])}
        onConfirm={handleBulkArchiveConfirm}
        deleting={archiving}
      />
    </Box>
  );
}

export default Staffs;
