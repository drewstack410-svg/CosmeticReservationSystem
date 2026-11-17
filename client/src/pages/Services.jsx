import { useCallback, useEffect, useMemo, useState } from 'react';
import {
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
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import {
  Add,
  ArchiveOutlined,
  CategoryOutlined,
  EditOutlined,
  LocalOfferOutlined,
  MedicalServices,
  Search,
  UnarchiveOutlined,
} from '@mui/icons-material';
import {
  archiveService,
  bulkApplyServicePromos,
  createService,
  fetchServicesForAdmin,
  isServiceArchived,
  formatReservationFee,
  formatServiceAmount,
  getServiceOffer,
  unarchiveService,
  updateService,
} from '../api/services';
import { fetchServiceTypes } from '../api/serviceTypes';
import { uploadServiceImage } from '../services/serviceImageUpload';
import BulkPromoDialog from '../components/services/BulkPromoDialog';
import ServiceFormDialog from '../components/services/ServiceFormDialog';
import ServiceTypesDialog from '../components/services/ServiceTypesDialog';
import ServicesSkeleton from '../components/services/ServicesSkeleton';
import { palette } from '../theme/colors';
import { useLicense } from '../contexts/LicenseContext';
import { useCapstone } from '../config/capstone';
import { getProductLimit } from '../api/license';

function ServicesPage() {
  const { licenseProfile } = useLicense();
  const { isCapstone } = useCapstone();
  const [services, setServices] = useState([]);
  const [serviceTypes, setServiceTypes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [typesOpen, setTypesOpen] = useState(false);
  const [bulkPromoOpen, setBulkPromoOpen] = useState(false);
  const [editingService, setEditingService] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  const loadServices = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [servicesData, typesData] = await Promise.all([
        fetchServicesForAdmin(),
        fetchServiceTypes().catch(() => []),
      ]);
      setServices(Array.isArray(servicesData) ? servicesData : []);
      setServiceTypes(Array.isArray(typesData) ? typesData : []);
    } catch (err) {
      setError(err.message || 'Failed to load services');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadServices();
  }, [loadServices]);

  const productLimit = isCapstone ? null : getProductLimit(licenseProfile);
  const activeServiceCount = services.filter((service) => !isServiceArchived(service)).length;
  const atProductLimit = productLimit != null && activeServiceCount >= productLimit;

  const typeOptions = useMemo(() => {
    const names = new Set(serviceTypes.map((item) => item.name).filter(Boolean));
    services.forEach((service) => {
      if (service.specialty) names.add(service.specialty);
    });
    return [...names].sort((a, b) => a.localeCompare(b));
  }, [serviceTypes, services]);

  const filteredServices = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return services.filter((service) => {
      const archived = isServiceArchived(service);
      if (typeFilter && String(service.specialty || '') !== typeFilter) return false;
      if (statusFilter === 'archived') return archived;
      if (archived) return false;
      if (statusFilter === 'active' && service.active === false) return false;
      if (statusFilter === 'inactive' && service.active !== false) return false;
      if (!query) return true;
      const haystack = [service.name, service.specialty, service.promoType]
        .map((part) => String(part || '').toLowerCase())
        .join(' ');
      return haystack.includes(query);
    });
  }, [services, searchQuery, typeFilter, statusFilter]);

  const openCreate = () => {
    if (atProductLimit) {
      setError(`Service limit reached (${productLimit}). Upgrade your plan to add more.`);
      return;
    }
    setEditingService(null);
    setFormOpen(true);
  };

  const openEdit = (service) => {
    setEditingService(service);
    setFormOpen(true);
  };

  const handleSave = async ({ imageFile, imageUrl, ...payload }) => {
    setSaving(true);
    setError('');
    setMessage('');

    try {
      let resolvedImageUrl = imageUrl || '';

      if (editingService?.id) {
        if (imageFile) {
          resolvedImageUrl = await uploadServiceImage(imageFile, editingService.id);
        }
        await updateService(editingService.id, { ...payload, imageUrl: resolvedImageUrl });
        setMessage('Service updated.');
      } else {
        if (productLimit != null && activeServiceCount >= productLimit) {
          setError(`Service limit reached (${productLimit}). Upgrade your plan to add more.`);
          return;
        }
        const created = await createService({ ...payload, imageUrl: '' });
        if (imageFile) {
          resolvedImageUrl = await uploadServiceImage(imageFile, created.id);
          await updateService(created.id, { imageUrl: resolvedImageUrl });
        }
        setMessage('Service created.');
      }
      setFormOpen(false);
      setEditingService(null);
      await loadServices();
    } catch (err) {
      setError(err.message || 'Failed to save service');
    } finally {
      setSaving(false);
    }
  };

  const handleBulkPromo = async (payload) => {
    setSaving(true);
    setError('');
    setMessage('');
    try {
      const result = await bulkApplyServicePromos(payload);
      const count = result?.updatedCount ?? 0;
      const notified = result?.notified === true;
      setMessage(
        payload.clearPromo
          ? `Cleared promos on ${count} service${count === 1 ? '' : 's'}.`
          : `Promo applied to ${count} service${count === 1 ? '' : 's'}.${
            notified ? ' Clients are being notified.' : ''
          }`,
      );
      setBulkPromoOpen(false);
      await loadServices();
    } catch (err) {
      setError(err.message || 'Failed to apply promo');
    } finally {
      setSaving(false);
    }
  };

  const handleArchiveToggle = async (service) => {
    const archived = isServiceArchived(service);
    const confirmed = window.confirm(
      archived
        ? `Restore "${service.name}"? It will be available for booking again.`
        : `Archive "${service.name}"? It stays on record and can be restored later.`,
    );
    if (!confirmed) return;

    setError('');
    setMessage('');

    try {
      if (archived) {
        await unarchiveService(service.id);
        setMessage('Service restored.');
      } else {
        await archiveService(service.id);
        setMessage('Service archived.');
      }
      await loadServices();
    } catch (err) {
      setError(err.message || (archived ? 'Failed to restore service' : 'Failed to archive service'));
    }
  };

  return (
    <Box>
      {loading ? (
        <ServicesSkeleton />
      ) : (
        <>
          <Stack
            direction={{ xs: 'column', sm: 'row' }}
            justifyContent="space-between"
            alignItems={{ xs: 'stretch', sm: 'center' }}
            spacing={2}
            sx={{ mb: 3 }}
          >
            <Box>
              <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 0.5 }}>
                <MedicalServices color="primary" />
                <Typography variant="h5" fontWeight={700}>
                  Services
                </Typography>
              </Stack>
              <Typography variant="body2" color="text.secondary">
                Manage clinic services. Archive hides a service from booking without deleting it.
              </Typography>
            </Box>
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1}>
              <Button
                variant="outlined"
                startIcon={<CategoryOutlined />}
                onClick={() => setTypesOpen(true)}
              >
                Service types
              </Button>
              <Button
                variant="outlined"
                startIcon={<LocalOfferOutlined />}
                onClick={() => setBulkPromoOpen(true)}
              >
                Set promo
              </Button>
              <Button
                variant="contained"
                disableElevation
                startIcon={<Add />}
                onClick={openCreate}
                disabled={atProductLimit}
              >
                Add service
              </Button>
            </Stack>
          </Stack>

          {error && (
            <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>
              {error}
            </Alert>
          )}
          {productLimit != null ? (
            <Alert severity={atProductLimit ? 'warning' : 'info'} sx={{ mb: 2 }}>
              Services: {services.length} / {productLimit}
              {atProductLimit ? ' — limit reached for this plan.' : ''}
            </Alert>
          ) : null}
          {message && (
            <Alert severity="success" sx={{ mb: 2 }} onClose={() => setMessage('')}>
              {message}
            </Alert>
          )}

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
            <Stack direction={{ xs: 'column', md: 'row' }} spacing={1.5}>
              <TextField
                size="small"
                placeholder="Search services"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                fullWidth
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <Search fontSize="small" color="action" />
                    </InputAdornment>
                  ),
                }}
              />
              <TextField
                select
                size="small"
                label="Service type"
                value={typeFilter}
                onChange={(event) => setTypeFilter(event.target.value)}
                sx={{ minWidth: { md: 180 } }}
              >
                <MenuItem value="">All types</MenuItem>
                {typeOptions.map((name) => (
                  <MenuItem key={name} value={name}>{name}</MenuItem>
                ))}
              </TextField>
              <TextField
                select
                size="small"
                label="Status"
                value={statusFilter}
                onChange={(event) => setStatusFilter(event.target.value)}
                sx={{ minWidth: { md: 140 } }}
              >
                <MenuItem value="all">All</MenuItem>
                <MenuItem value="active">Active</MenuItem>
                <MenuItem value="inactive">Inactive</MenuItem>
                <MenuItem value="archived">Archived</MenuItem>
              </TextField>
            </Stack>
          </Paper>

          <Paper variant="outlined" sx={{ borderColor: palette.border, overflow: 'hidden' }}>
            <TableContainer>
              <Table>
                <TableHead>
                  <TableRow>
                    <TableCell>Image</TableCell>
                    <TableCell>Name</TableCell>
                    <TableCell>Service type</TableCell>
                    <TableCell align="right">Price</TableCell>
                    <TableCell>Promo</TableCell>
                    <TableCell>Reservation fee</TableCell>
                    <TableCell align="center">Status</TableCell>
                    <TableCell align="right">Actions</TableCell>
                  </TableRow>
                </TableHead>
                <TableBody>
                  {filteredServices.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={8}>
                        <Typography variant="body2" color="text.secondary" sx={{ py: 3 }}>
                          {services.length === 0
                            ? 'No services yet. Add your first service to make it available in the mobile app.'
                            : 'No services match your filters.'}
                        </Typography>
                      </TableCell>
                    </TableRow>
                  )}
                  {filteredServices.map((service) => {
                    const reservationLabel = formatReservationFee(service);
                    const offer = getServiceOffer(service);
                    return (
                      <TableRow key={service.id} hover>
                        <TableCell>
                          <Avatar
                            variant="rounded"
                            src={service.imageUrl || undefined}
                            alt={service.name}
                            sx={{ width: 48, height: 48 }}
                          >
                            <MedicalServices fontSize="small" />
                          </Avatar>
                        </TableCell>
                        <TableCell sx={{ fontWeight: 600 }}>{service.name}</TableCell>
                        <TableCell>
                          <Typography variant="body2" color="text.secondary">
                            {service.specialty || '—'}
                          </Typography>
                        </TableCell>
                        <TableCell align="right">
                          ₱{formatServiceAmount(offer.regularPrice)}
                        </TableCell>
                        <TableCell>
                          {offer.hasPromo ? (
                            <Stack spacing={0.15}>
                              {offer.promoType ? (
                                <Typography variant="caption" fontWeight={700}>
                                  {offer.promoType}
                                </Typography>
                              ) : null}
                              <Typography variant="body2" color={offer.promoPrice != null ? 'text.primary' : 'text.secondary'}>
                                {offer.promoPrice != null ? `₱${formatServiceAmount(offer.promoPrice)}` : 'Regular price'}
                              </Typography>
                            </Stack>
                          ) : (
                            <Typography variant="body2" color="text.secondary">—</Typography>
                          )}
                        </TableCell>
                        <TableCell sx={{ maxWidth: 200 }}>
                          <Typography variant="caption" color="text.secondary">
                            {reservationLabel || '—'}
                          </Typography>
                        </TableCell>
                        <TableCell align="center">
                          <Chip
                            size="small"
                            label={isServiceArchived(service) ? 'Archived' : (service.active ? 'Active' : 'Inactive')}
                            color={isServiceArchived(service) ? 'warning' : (service.active ? 'success' : 'default')}
                            variant={service.active && !isServiceArchived(service) ? 'filled' : 'outlined'}
                          />
                        </TableCell>
                        <TableCell align="right">
                          {!isServiceArchived(service) && (
                            <Tooltip title="Edit">
                              <IconButton size="small" onClick={() => openEdit(service)}>
                                <EditOutlined fontSize="small" />
                              </IconButton>
                            </Tooltip>
                          )}
                          <Tooltip title={isServiceArchived(service) ? 'Restore' : 'Archive'}>
                            <IconButton
                              size="small"
                              color={isServiceArchived(service) ? 'primary' : 'warning'}
                              onClick={() => handleArchiveToggle(service)}
                            >
                              {isServiceArchived(service)
                                ? <UnarchiveOutlined fontSize="small" />
                                : <ArchiveOutlined fontSize="small" />}
                            </IconButton>
                          </Tooltip>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </TableContainer>
          </Paper>

          <ServiceFormDialog
            open={formOpen}
            initialValues={editingService}
            saving={saving}
            onClose={() => {
              if (!saving) {
                setFormOpen(false);
                setEditingService(null);
              }
            }}
            onSubmit={handleSave}
          />

          <BulkPromoDialog
            open={bulkPromoOpen}
            services={services}
            saving={saving}
            onClose={() => {
              if (!saving) setBulkPromoOpen(false);
            }}
            onSubmit={handleBulkPromo}
          />

          <ServiceTypesDialog
            open={typesOpen}
            onClose={() => setTypesOpen(false)}
            onChanged={loadServices}
          />
        </>
      )}
    </Box>
  );
}

export default ServicesPage;
