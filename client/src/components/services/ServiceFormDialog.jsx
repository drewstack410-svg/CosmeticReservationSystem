import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  Grid,
  MenuItem,
  Stack,
  Switch,
  TextField,
  Typography,
} from '@mui/material';
import { CloudUpload } from '@mui/icons-material';
import { fetchServiceTypes } from '../../api/serviceTypes';
import {
  fetchDoctors,
  formatDoctorSpecialtiesLabel,
  formatUserName,
} from '../../api/users';
import { validateLogoFile } from '../../services/logoUpload';
import { palette } from '../../theme/colors';

const INITIAL_VALUES = {
  name: '',
  description: '',
  amount: '',
  promoType: '',
  promoPrice: '',
  reservationFee: '',
  active: true,
  imageUrl: '',
  specialty: '',
  assignedDoctorId: '',
  assignedDoctorName: '',
};

function ServiceFormDialog({
  open,
  initialValues,
  saving,
  onClose,
  onSubmit,
}) {
  const [values, setValues] = useState(INITIAL_VALUES);
  const [errors, setErrors] = useState({});
  const [imageFile, setImageFile] = useState(null);
  const [imageError, setImageError] = useState('');
  const [dragging, setDragging] = useState(false);
  const [serviceTypes, setServiceTypes] = useState([]);
  const [typesLoading, setTypesLoading] = useState(false);
  const [typesError, setTypesError] = useState('');
  const [doctors, setDoctors] = useState([]);
  const [doctorsLoading, setDoctorsLoading] = useState(false);
  const inputRef = useRef(null);

  const typeOptions = useMemo(() => {
    const options = new Set(serviceTypes.map((item) => item.name).filter(Boolean));
    const current = values.specialty?.trim();
    if (current) options.add(current);
    return [...options].sort((a, b) => a.localeCompare(b));
  }, [serviceTypes, values.specialty]);

  const doctorOptions = useMemo(() => {
    const specialty = values.specialty.trim().toLowerCase();
    const list = Array.isArray(doctors) ? doctors : [];
    if (!specialty) return list;
    const matched = list.filter((doctor) => {
      const specialties = Array.isArray(doctor.specialties)
        ? doctor.specialties.map((item) => String(item || '').trim().toLowerCase())
        : [];
      return specialties.includes(specialty);
    });
    // Keep currently assigned doctor visible even if specialty filter excludes them.
    const assignedId = values.assignedDoctorId.trim();
    if (assignedId && !matched.some((doctor) => doctor.id === assignedId)) {
      const current = list.find((doctor) => doctor.id === assignedId);
      if (current) return [current, ...matched];
    }
    return matched.length ? matched : list;
  }, [doctors, values.specialty, values.assignedDoctorId]);

  const previewUrl = useMemo(() => {
    if (imageFile) {
      return URL.createObjectURL(imageFile);
    }
    return values.imageUrl || '';
  }, [imageFile, values.imageUrl]);

  useEffect(() => {
    if (!imageFile) return undefined;
    return () => URL.revokeObjectURL(previewUrl);
  }, [imageFile, previewUrl]);

  useEffect(() => {
    if (!open) return;

    if (initialValues) {
      setValues({
        name: initialValues.name || '',
        description: initialValues.description || '',
        amount: String(initialValues.amount ?? ''),
        promoType: initialValues.promoType || '',
        promoPrice: initialValues.promoPrice == null || initialValues.promoPrice === ''
          ? ''
          : String(initialValues.promoPrice),
        reservationFee: String(initialValues.reservationFee ?? ''),
        active: initialValues.active !== false,
        imageUrl: initialValues.imageUrl || '',
        specialty: initialValues.specialty || '',
        assignedDoctorId: initialValues.assignedDoctorId || '',
        assignedDoctorName: initialValues.assignedDoctorName || '',
      });
    } else {
      setValues(INITIAL_VALUES);
    }
    setImageFile(null);
    setImageError('');
    setDragging(false);
    setErrors({});
  }, [open, initialValues]);

  useEffect(() => {
    if (!open) return undefined;

    let cancelled = false;
    setTypesLoading(true);
    setDoctorsLoading(true);
    setTypesError('');

    Promise.all([
      fetchServiceTypes().catch((err) => {
        throw err;
      }),
      fetchDoctors().catch(() => []),
    ])
      .then(([typesData, doctorsData]) => {
        if (cancelled) return;
        setServiceTypes(Array.isArray(typesData) ? typesData : []);
        setDoctors(Array.isArray(doctorsData) ? doctorsData : []);
        setTypesError('');
      })
      .catch((err) => {
        if (cancelled) return;
        setServiceTypes([]);
        setDoctors([]);
        setTypesError(err.message || 'Failed to load service types');
      })
      .finally(() => {
        if (!cancelled) {
          setTypesLoading(false);
          setDoctorsLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [open]);

  const processImageFile = useCallback((file) => {
    if (!file) return;

    const validationError = validateLogoFile(file);
    if (validationError) {
      setImageError(validationError);
      return;
    }

    setImageError('');
    setImageFile(file);
  }, []);

  const onDragEnter = (event) => {
    event.preventDefault();
    event.stopPropagation();
    if (!saving) setDragging(true);
  };

  const onDragLeave = (event) => {
    event.preventDefault();
    event.stopPropagation();
    setDragging(false);
  };

  const onDragOver = (event) => {
    event.preventDefault();
    event.stopPropagation();
  };

  const onDrop = (event) => {
    event.preventDefault();
    event.stopPropagation();
    setDragging(false);
    if (saving) return;
    processImageFile(event.dataTransfer.files?.[0]);
  };

  const openFilePicker = () => {
    if (!saving) inputRef.current?.click();
  };

  const handleChange = (field) => (event) => {
    const value = field === 'active' ? event.target.checked : event.target.value;
    setValues((prev) => ({ ...prev, [field]: value }));
    setErrors((prev) => ({ ...prev, [field]: '' }));
  };

  const handleDoctorChange = (event) => {
    const nextId = event.target.value;
    if (!nextId) {
      setValues((prev) => ({
        ...prev,
        assignedDoctorId: '',
        assignedDoctorName: '',
      }));
      return;
    }
    const doctor = doctors.find((item) => item.id === nextId);
    setValues((prev) => ({
      ...prev,
      assignedDoctorId: nextId,
      assignedDoctorName: doctor
        ? (doctor.name || formatUserName(doctor) || doctor.email || '')
        : prev.assignedDoctorName,
    }));
  };

  const handleImageSelect = (event) => {
    processImageFile(event.target.files?.[0]);
    event.target.value = '';
  };

  const handleRemoveImage = () => {
    setImageFile(null);
    setImageError('');
    setValues((prev) => ({ ...prev, imageUrl: '' }));
  };

  const validate = () => {
    const nextErrors = {};
    const name = values.name.trim();
    const amount = Number(values.amount);
    const promoPrice = values.promoPrice === '' ? null : Number(values.promoPrice);
    const reservationFee = values.reservationFee === ''
      ? 0
      : Number(values.reservationFee);

    if (!name) {
      nextErrors.name = 'Service name is required';
    } else if (name.length > 120) {
      nextErrors.name = 'Name must be less than 120 characters';
    }

    if (values.amount === '' || Number.isNaN(amount) || amount < 0) {
      nextErrors.amount = 'Enter a valid price (0 or greater)';
    }

    if (values.promoType.trim().length > 80) {
      nextErrors.promoType = 'Promo type must be less than 80 characters';
    }

    if (values.promoPrice !== '' && (promoPrice == null || Number.isNaN(promoPrice) || promoPrice < 0)) {
      nextErrors.promoPrice = 'Enter a valid promo price (0 or greater)';
    } else if (
      promoPrice != null
      && Number.isFinite(amount)
      && amount >= 0
      && promoPrice > amount
    ) {
      nextErrors.promoPrice = 'Promo price cannot be higher than the regular price';
    }

    const priceCap = promoPrice != null && Number.isFinite(promoPrice) && promoPrice >= 0 && promoPrice < amount
      ? promoPrice
      : amount;

    if (
      values.reservationFee !== ''
      && (Number.isNaN(reservationFee) || reservationFee < 0)
    ) {
      nextErrors.reservationFee = 'Enter a valid reservation fee (0 or greater)';
    } else if (
      Number.isFinite(amount)
      && amount >= 0
      && Number.isFinite(reservationFee)
      && reservationFee > priceCap
    ) {
      nextErrors.reservationFee = 'Reservation fee cannot exceed the price clients pay';
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    if (!validate()) return;

    const amount = Number(values.amount);
    const promoPrice = values.promoPrice === '' ? null : Number(values.promoPrice);
    const reservationFee = values.reservationFee === ''
      ? 0
      : Number(values.reservationFee);

    onSubmit({
      name: values.name.trim(),
      description: values.description.trim(),
      amount,
      promoType: values.promoType.trim(),
      promoPrice: promoPrice != null && Number.isFinite(promoPrice) ? promoPrice : null,
      reservationFee: Number.isFinite(reservationFee) ? reservationFee : 0,
      active: values.active,
      imageUrl: values.imageUrl,
      specialty: values.specialty.trim(),
      assignedDoctorId: values.assignedDoctorId.trim(),
      assignedDoctorName: values.assignedDoctorName.trim(),
      imageFile,
    });
  };

  return (
    <Dialog open={open} onClose={saving ? undefined : onClose} fullWidth maxWidth="md">
      <form onSubmit={handleSubmit} noValidate>
        <DialogTitle>{initialValues ? 'Edit service' : 'Add service'}</DialogTitle>
        <DialogContent>
          <Grid container spacing={2.5} sx={{ pt: 1 }}>
            <Grid size={{ xs: 12, md: 5 }}>
              <Typography variant="body2" fontWeight={600} sx={{ mb: 1 }}>
                Service image
              </Typography>
              <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1.5 }}>
                Shown on the landing page and mobile app. Drag and drop or click to upload. PNG, JPG, or WebP up to 2 MB.
              </Typography>
              <input
                ref={inputRef}
                type="file"
                hidden
                accept="image/png,image/jpeg,image/webp"
                onChange={handleImageSelect}
                disabled={saving}
              />
              <Box
                role="button"
                tabIndex={saving ? -1 : 0}
                onClick={openFilePicker}
                onKeyDown={(event) => {
                  if (event.key === 'Enter' || event.key === ' ') {
                    event.preventDefault();
                    openFilePicker();
                  }
                }}
                onDragEnter={onDragEnter}
                onDragLeave={onDragLeave}
                onDragOver={onDragOver}
                onDrop={onDrop}
                sx={{
                  minHeight: 200,
                  border: `2px dashed ${dragging ? palette.primary : palette.border}`,
                  borderRadius: 1,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'text.secondary',
                  mb: 1.5,
                  overflow: 'hidden',
                  cursor: saving ? 'not-allowed' : 'pointer',
                  bgcolor: dragging ? palette.navHover : palette.paper,
                  opacity: saving ? 0.6 : 1,
                  transition: 'border-color 0.2s ease, background-color 0.2s ease',
                  '&:hover': {
                    borderColor: saving ? palette.border : palette.primary,
                    bgcolor: saving ? palette.paper : palette.navHover,
                  },
                }}
              >
                {previewUrl ? (
                  <Box
                    component="img"
                    src={previewUrl}
                    alt="Service preview"
                    sx={{
                      width: '100%',
                      maxHeight: 240,
                      objectFit: 'cover',
                      display: 'block',
                    }}
                  />
                ) : (
                  <Stack alignItems="center" spacing={0.5} sx={{ py: 2, px: 2 }}>
                    <CloudUpload sx={{ fontSize: 32, color: palette.textMuted }} />
                    <Typography variant="body2" fontWeight={600}>
                      Drag & drop service image
                    </Typography>
                    <Typography variant="caption" color="text.secondary">
                      or click to browse
                    </Typography>
                  </Stack>
                )}
              </Box>
              {previewUrl && (
                <Stack direction="row" spacing={1} sx={{ mb: 1 }}>
                  <Button
                    type="button"
                    variant="outlined"
                    startIcon={<CloudUpload />}
                    onClick={openFilePicker}
                    disabled={saving}
                  >
                    Change image
                  </Button>
                  <Button type="button" color="inherit" onClick={handleRemoveImage} disabled={saving}>
                    Remove
                  </Button>
                </Stack>
              )}
              {imageError && (
                <Typography variant="caption" color="error" sx={{ display: 'block', mb: 1 }}>
                  {imageError}
                </Typography>
              )}
              <TextField
                label="Description"
                value={values.description}
                onChange={handleChange('description')}
                multiline
                minRows={4}
                fullWidth
                helperText="Optional details shown with the service."
              />
            </Grid>

            <Grid size={{ xs: 12, md: 7 }}>
              <Stack spacing={2}>
                <TextField
                  label="Service name"
                  value={values.name}
                  onChange={handleChange('name')}
                  error={Boolean(errors.name)}
                  helperText={errors.name}
                  required
                  fullWidth
                />
                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                  <TextField
                    label="Service type"
                    name="specialty"
                    select
                    value={values.specialty}
                    onChange={handleChange('specialty')}
                    disabled={saving || typesLoading}
                    fullWidth
                    helperText={
                      typesError
                      || (typeOptions.length === 0 && !typesLoading
                        ? 'Add a service type first (Service types button).'
                        : 'Choose a type for this service.')
                    }
                    error={Boolean(typesError)}
                  >
                    <MenuItem value="">
                      <em>No type</em>
                    </MenuItem>
                    {typeOptions.map((typeName) => (
                      <MenuItem key={typeName} value={typeName}>
                        {typeName}
                      </MenuItem>
                    ))}
                  </TextField>
                  <TextField
                    label="Assigned specialist (POS)"
                    select
                    value={values.assignedDoctorId}
                    onChange={handleDoctorChange}
                    disabled={saving || doctorsLoading}
                    fullWidth
                    helperText="Used on Point of Sale when this service is selected."
                  >
                    <MenuItem value="">
                      <em>No assigned specialist</em>
                    </MenuItem>
                    {doctorOptions.map((doctor) => {
                      const label = doctor.name || formatUserName(doctor) || doctor.email || doctor.id;
                      const specialties = formatDoctorSpecialtiesLabel(doctor);
                      return (
                        <MenuItem key={doctor.id} value={doctor.id}>
                          {specialties ? `${label} · ${specialties}` : label}
                        </MenuItem>
                      );
                    })}
                  </TextField>
                </Stack>
                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                  <TextField
                    label="Price (PHP)"
                    value={values.amount}
                    onChange={handleChange('amount')}
                    error={Boolean(errors.amount)}
                    helperText={errors.amount}
                    type="number"
                    inputProps={{ min: 0, step: '0.01' }}
                    required
                    fullWidth
                  />
                  <TextField
                    label="Reservation fee (PHP)"
                    value={values.reservationFee}
                    onChange={handleChange('reservationFee')}
                    error={Boolean(errors.reservationFee)}
                    helperText={
                      errors.reservationFee
                      || 'Paid on mobile booking. Must be ≤ price. Non-refundable.'
                    }
                    type="number"
                    inputProps={{ min: 0, step: '0.01' }}
                    fullWidth
                  />
                </Stack>
                <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
                  <TextField
                    label="Promo type"
                    value={values.promoType}
                    onChange={handleChange('promoType')}
                    error={Boolean(errors.promoType)}
                    helperText={errors.promoType || 'Optional label, e.g. Summer sale. Saving a promo notifies all clients.'}
                    inputProps={{ maxLength: 80 }}
                    fullWidth
                  />
                  <TextField
                    label="Promo price (PHP)"
                    value={values.promoPrice}
                    onChange={handleChange('promoPrice')}
                    error={Boolean(errors.promoPrice)}
                    helperText={
                      errors.promoPrice
                      || 'Optional sale price for landing, POS, and mobile. Clients get a push when this changes.'
                    }
                    type="number"
                    inputProps={{ min: 0, step: '0.01' }}
                    fullWidth
                  />
                </Stack>
                <Box>
                  <FormControlLabel
                    control={(
                      <Switch
                        checked={values.active}
                        onChange={handleChange('active')}
                        color="primary"
                      />
                    )}
                    label="Active"
                  />
                  <Typography variant="caption" color="text.secondary" display="block">
                    Active services appear on the landing page, POS, and mobile app.
                  </Typography>
                </Box>
              </Stack>
            </Grid>
          </Grid>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" variant="contained" disableElevation disabled={saving}>
            {saving ? 'Saving…' : initialValues ? 'Save changes' : 'Add service'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}

ServiceFormDialog.propTypes = {
  open: PropTypes.bool.isRequired,
  initialValues: PropTypes.object,
  saving: PropTypes.bool,
  onClose: PropTypes.func.isRequired,
  onSubmit: PropTypes.func.isRequired,
};

export default ServiceFormDialog;
