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
import { DeleteOutline, Edit, ExpandMore, FilterList, Search } from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import { fetchCompany, saveCompany } from '../services/companyApi';
import { useCompany } from '../contexts/CompanyProvider';
import {
  CUSTOMER_ROLE_KEY,
  deleteUser,
  fetchUsers,
  formatUserName,
  updateUser,
} from '../api/users';
import { uploadUserPhoto } from '../services/userPhotoUpload';
import BulkDeleteDialog from '../components/common/BulkDeleteDialog';
import ResponsiveTableCards from '../components/common/ResponsiveTableCards';
import CustomerCard from '../components/customers/CustomerCard';
import CustomersSkeleton from '../components/customers/CustomersSkeleton';
import UserFormDialog from '../components/users/UserFormDialog';
import {
  CUSTOMER_SORT_OPTIONS,
  filterAndSortCustomers,
  getCustomerTimestamp,
} from '../utils/customers';
import { SIGNUP_GENDERS } from '../utils/validation';
import { palette } from '../theme/colors';

function getGenderLabel(value) {
  if (!value) return '—';
  return SIGNUP_GENDERS.find((option) => option.value === value)?.label || value;
}

function formatJoinedDate(value) {
  if (!value) return '—';
  const timestamp = getCustomerTimestamp(value);
  if (!timestamp) return '—';
  return new Date(timestamp).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

function Customers() {
  const navigate = useNavigate();
  const { refreshCompany } = useCompany();
  const [vipFee, setVipFee] = useState('');
  const [vipFeeSaving, setVipFeeSaving] = useState(false);
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('md'));
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [selectedIds, setSelectedIds] = useState(() => new Set());
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [genderFilter, setGenderFilter] = useState('');
  const [sortBy, setSortBy] = useState('name_asc');

  const loadUsers = useCallback(async ({ silent = false } = {}) => {
    if (!silent) {
      setLoading(true);
      setError('');
    }

    try {
      const usersData = await fetchUsers();
      setUsers(Array.isArray(usersData) ? usersData : []);
    } catch (err) {
      if (!silent) {
        setError(err.message || 'Failed to load customers');
      }
    } finally {
      if (!silent) {
        setLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetchCompany()
      .then((data) => {
        if (cancelled) return;
        const amount = Number(data?.profile?.vipFee);
        setVipFee(Number.isFinite(amount) && amount > 0 ? String(amount) : '');
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  const saveVipFee = async () => {
    const amount = vipFee.trim() === '' ? 0 : Number(vipFee);
    if (!Number.isFinite(amount) || amount < 0) {
      setError('Enter a VIP fee of 0 or more.');
      return;
    }
    setVipFeeSaving(true);
    setError('');
    setMessage('');
    try {
      await saveCompany({ profile: { vipFee: amount } });
      await refreshCompany();
      setMessage(amount > 0
        ? `VIP fee saved (₱${amount.toLocaleString('en-PH')}).`
        : 'VIP fee cleared.');
    } catch (err) {
      setError(err.message || 'Failed to save VIP fee');
    } finally {
      setVipFeeSaving(false);
    }
  };

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const customerUsers = useMemo(
    () => users.filter((user) => (user.role || CUSTOMER_ROLE_KEY) === CUSTOMER_ROLE_KEY),
    [users],
  );

  const filteredUsers = useMemo(
    () => filterAndSortCustomers(customerUsers, {
      searchQuery,
      genderFilter,
      addressFilter: '',
      sortBy,
    }),
    [customerUsers, searchQuery, genderFilter, sortBy],
  );

  const hasActiveFilters = Boolean(
    searchQuery.trim() || genderFilter || sortBy !== 'name_asc',
  );

  const hasSecondaryFilters = Boolean(
    genderFilter || sortBy !== 'name_asc',
  );

  const selectedCount = selectedIds.size;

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
    setGenderFilter('');
    setSortBy('name_asc');
  };

  const handleOpenProfile = useCallback((user) => {
    navigate(`/dashboard/customers/${user.id}`);
  }, [navigate]);

  const handleEdit = useCallback((user) => {
    setEditingUser(user);
    setFormOpen(true);
    setMessage('');
  }, []);

  const handleFormClose = () => {
    if (saving) return;
    setFormOpen(false);
    setEditingUser(null);
  };

  const handleFormSubmit = async (form) => {
    if (!editingUser?.id) return;

    setSaving(true);
    setError('');
    setMessage('');
    try {
      const updatePayload = {
        firstName: form.firstName.trim(),
        middleName: form.middleName.trim(),
        lastName: form.lastName.trim(),
        displayName: [form.firstName, form.lastName].filter(Boolean).join(' ').trim(),
        role: CUSTOMER_ROLE_KEY,
        isVip: form.isVip === true,
      };

      if (form.photoFile) {
        updatePayload.photoURL = await uploadUserPhoto(form.photoFile, editingUser.id);
      }

      await updateUser(editingUser.id, updatePayload);

      setMessage('Customer updated.');
      setFormOpen(false);
      setEditingUser(null);
      await loadUsers({ silent: true });
    } catch (err) {
      setError(err.message || 'Failed to save customer');
    } finally {
      setSaving(false);
    }
  };

  const handleBulkDeleteConfirm = async () => {
    if (!selectedCount) return;

    setDeleting(true);
    setError('');
    setMessage('');
    try {
      await Promise.all([...selectedIds].map((id) => deleteUser(id)));
      setMessage(`${selectedCount} customer${selectedCount === 1 ? '' : 's'} deleted.`);
      setSelectedIds(new Set());
      setBulkDeleteOpen(false);
      await loadUsers({ silent: true });
    } catch (err) {
      setError(err.message || 'Failed to delete customers');
    } finally {
      setDeleting(false);
    }
  };

  const renderRowActions = useCallback((user) => (
    <Tooltip title="Edit">
      <IconButton
        size="small"
        aria-label="Edit customer"
        onClick={(event) => {
          event.stopPropagation();
          handleEdit(user);
        }}
      >
        <Edit fontSize="small" />
      </IconButton>
    </Tooltip>
  ), [handleEdit]);

  const customerColumns = useMemo(() => [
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
          <Stack spacing={0.25}>
            <Typography variant="body2" fontWeight={600}>
              {formatUserName(user)}
            </Typography>
            {user.isVip ? (
              <Chip label="VIP" size="small" color="warning" sx={{ alignSelf: 'flex-start', height: 20 }} />
            ) : null}
          </Stack>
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
      id: 'status',
      label: 'Status',
      render: (user) => (
        <Chip
          label={user.isVip ? 'VIP' : 'Non-VIP'}
          size="small"
          color={user.isVip ? 'warning' : 'default'}
          variant={user.isVip ? 'filled' : 'outlined'}
        />
      ),
    },
    {
      id: 'gender',
      label: 'Sex',
      render: (user) => (
        <Typography variant="body2">
          {getGenderLabel(user.gender)}
        </Typography>
      ),
    },
    {
      id: 'joined',
      label: 'Joined',
      render: (user) => (
        <Typography variant="body2" color="text.secondary">
          {formatJoinedDate(user.createdAt)}
        </Typography>
      ),
    },
  ], []);

  const searchField = (
    <TextField
      size="small"
      placeholder="Search name, email, or phone"
      value={searchQuery}
      onChange={(event) => setSearchQuery(event.target.value)}
      sx={{ flex: 1, minWidth: { md: 240 } }}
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

  const secondaryFilters = (
    <>
      <TextField
        select
        size="small"
        label="Sex"
        value={genderFilter}
        onChange={(event) => setGenderFilter(event.target.value)}
        sx={{ minWidth: { xs: '100%', md: 150 } }}
        fullWidth={isMobile}
      >
        <MenuItem value="">All</MenuItem>
        {SIGNUP_GENDERS.map((option) => (
          <MenuItem key={option.value} value={option.value}>
            {option.label}
          </MenuItem>
        ))}
      </TextField>
      <TextField
        select
        size="small"
        label="Sort by"
        value={sortBy}
        onChange={(event) => setSortBy(event.target.value)}
        sx={{ minWidth: { xs: '100%', md: 170 } }}
        fullWidth={isMobile}
      >
        {CUSTOMER_SORT_OPTIONS.map((option) => (
          <MenuItem key={option.value} value={option.value}>
            {option.label}
          </MenuItem>
        ))}
      </TextField>
      {hasActiveFilters && (
        <Button
          size="small"
          onClick={handleClearFilters}
          sx={{ flexShrink: 0, alignSelf: { xs: 'flex-start', md: 'center' } }}
        >
          Clear filters
        </Button>
      )}
    </>
  );

  const emptyMessage = customerUsers.length === 0
    ? 'No clients yet. Clients appear here when they sign up.'
    : 'No clients match your filters.';

  return (
    <Box>
      {(error || message) && (
        <Stack spacing={1} sx={{ mb: 2 }}>
          {error && <Alert severity="error">{error}</Alert>}
          {message && <Alert severity="success">{message}</Alert>}
        </Stack>
      )}

      {loading ? (
        <CustomersSkeleton />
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
                  Clients
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {isMobile
                    ? 'Select cards to delete in bulk, use Edit, or tap a card to open the profile.'
                    : 'Select rows to delete in bulk, use Edit in the Actions column, or click a row to open the profile.'}
                </Typography>
              </Box>
              <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
                {selectedCount > 0 && (
                  <Button
                    size="small"
                    variant="outlined"
                    color="error"
                    startIcon={<DeleteOutline />}
                    onClick={() => setBulkDeleteOpen(true)}
                  >
                    Delete ({selectedCount})
                  </Button>
                )}
                <Chip
                  label={`${filteredUsers.length} client${filteredUsers.length === 1 ? '' : 's'}`}
                  size="small"
                  variant="outlined"
                  sx={{ borderColor: palette.border }}
                />
                <TextField
                  label="VIP fee"
                  size="small"
                  value={vipFee}
                  onChange={(event) => setVipFee(event.target.value)}
                  placeholder="0"
                  type="number"
                  slotProps={{
                    htmlInput: { min: 0, step: '0.01' },
                    input: {
                      startAdornment: <InputAdornment position="start">₱</InputAdornment>,
                    },
                  }}
                  sx={{ width: 140 }}
                />
                <Button
                  size="small"
                  variant="contained"
                  onClick={saveVipFee}
                  disabled={vipFeeSaving}
                >
                  {vipFeeSaving ? 'Saving…' : 'Save'}
                </Button>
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
                      {secondaryFilters}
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
                {secondaryFilters}
              </Stack>
            )}
          </Paper>

          <ResponsiveTableCards
            items={filteredUsers}
            getRowKey={(user) => user.id}
            columns={customerColumns}
            renderCard={(user) => (
              <CustomerCard
                customer={user}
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
        saving={saving}
        variant="customer"
      />

      <BulkDeleteDialog
        open={bulkDeleteOpen}
        count={selectedCount}
        entityLabel="client"
        onClose={() => !deleting && setBulkDeleteOpen(false)}
        onConfirm={handleBulkDeleteConfirm}
        deleting={deleting}
      />
    </Box>
  );
}

export default Customers;
