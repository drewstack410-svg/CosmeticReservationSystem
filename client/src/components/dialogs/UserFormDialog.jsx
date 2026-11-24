import { useEffect, useMemo, useState } from 'react';
import PropTypes from 'prop-types';
import { Formik } from 'formik';
import {
  Autocomplete,
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  IconButton,
  MenuItem,
  Stack,
  Switch,
  TextField,
  Typography,
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import { USER_ROLES, emptyUserForm, fetchDoctorSpecialties, isDoctorRole, normalizeUserSpecialties } from '../../api/users';
import {
  buildCreateStaffValidationSchema,
  updateStaffValidationSchema,
  updateCustomerValidationSchema,
  STAFF_NAME_MAX,
} from '../../utils/validation';
import { useCapstone } from '../../config/capstone';
import PasswordField from '../fields/PasswordField';
import UserPhotoUpload from '../uploads/UserPhotoUpload';

function lettersOnlyNameChange(handleChange) {
  return (event) => {
    const next = String(event.target.value || '').replace(/[0-9]/g, '');
    handleChange({
      ...event,
      target: {
        ...event.target,
        name: event.target.name,
        value: next.slice(0, STAFF_NAME_MAX),
      },
    });
  };
}

const CUSTOMER_ROLE_KEY = 'customer';

function buildRoleOptions(roles) {
  const options = roles?.length
    ? roles.map((role) => ({ value: role.key, label: role.label || role.key }))
    : USER_ROLES.map((role) => ({
        value: role === 'staff' ? 'staff' : role,
        label: role === 'staff'
          ? 'Receptionist'
          : role.charAt(0).toUpperCase() + role.slice(1),
      }));

  // Admin, doctor, and receptionist (staff) are assignable member roles.
  // Receptionist is stored as `staff`; drop duplicate `receptionist` / same-label entries.
  const seenLabels = new Set();
  return options.filter((role) => {
    const key = String(role.value || '').trim().toLowerCase();
    if (!key || key === CUSTOMER_ROLE_KEY) return false;
    if (key === 'receptionist') return false;

    const labelKey = String(role.label || role.value || '').trim().toLowerCase();
    if (labelKey && seenLabels.has(labelKey)) return false;
    if (labelKey) seenLabels.add(labelKey);
    return true;
  });
}

function getInitialValues(initialValues, roleOptions, isEdit) {
  const defaultRole = isEdit
    ? (initialValues?.role ?? roleOptions[0]?.value ?? 'admin')
    : (roleOptions[0]?.value ?? 'admin');

  return {
    ...emptyUserForm,
    ...initialValues,
    email: initialValues?.email ?? '',
    role: initialValues?.role ?? defaultRole,
    specialties: normalizeUserSpecialties(initialValues),
    photoURL: initialValues?.photoURL ?? '',
    showOnLandingPage: Boolean(initialValues?.showOnLandingPage),
    landingDescription: initialValues?.landingDescription ?? '',
    isVip: Boolean(initialValues?.isVip),
    password: '',
    confirmPassword: '',
  };
}

function UserFormDialog({
  open,
  initialValues,
  onClose,
  onSubmit,
  onSetAvailability = null,
  saving = false,
  roles = null,
  variant = 'staff',
}) {
  const [specialtyOptions, setSpecialtyOptions] = useState([]);
  const [specialtiesLoading, setSpecialtiesLoading] = useState(false);

  const { isCapstone } = useCapstone();
  const isCustomer = variant === 'customer';
  const isEdit = isCustomer ? Boolean(initialValues?.id) : Boolean(initialValues?.id);
  const omitDoctorPassword = isCapstone && !isEdit && !isCustomer;
  const roleOptions = useMemo(
    () => buildRoleOptions(roles),
    [roles, isEdit],
  );
  const formInitialValues = useMemo(
    () => getInitialValues(initialValues, roleOptions, isEdit),
    [initialValues, roleOptions, isEdit],
  );
  const validationSchema = useMemo(() => {
    if (isCustomer) return updateCustomerValidationSchema;
    if (isEdit) return updateStaffValidationSchema;
    return buildCreateStaffValidationSchema({ omitDoctorPassword });
  }, [isCustomer, isEdit, omitDoctorPassword]);

  useEffect(() => {
    if (!open) return undefined;

    let cancelled = false;
    setSpecialtiesLoading(true);

    fetchDoctorSpecialties()
      .then((data) => {
        if (!cancelled) {
          setSpecialtyOptions(Array.isArray(data) ? data : []);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setSpecialtyOptions([]);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setSpecialtiesLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [open]);

  const mergedSpecialtyOptions = useMemo(() => {
    const options = new Set(specialtyOptions);
    formInitialValues.specialties.forEach((specialty) => {
      if (specialty?.trim()) {
        options.add(specialty.trim());
      }
    });
    return [...options].sort((a, b) => a.localeCompare(b));
  }, [specialtyOptions, formInitialValues.specialties]);

  return (
    <Dialog open={open} onClose={saving ? undefined : onClose} maxWidth="sm" fullWidth>
      {open && (
      <Formik
        key={initialValues?.id ?? 'new'}
        initialValues={formInitialValues}
        validationSchema={validationSchema}
        onSubmit={(values, { setSubmitting }) => {
          onSubmit({ ...values, photoFile: values.photoFile ?? null });
          setSubmitting(false);
        }}
      >
        {({
          values,
          errors,
          touched,
          handleChange,
          handleBlur,
          handleSubmit,
          setFieldValue,
          setFieldTouched,
          isSubmitting,
        }) => (
          <>
            <DialogTitle sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', pr: 1 }}>
              {isCustomer ? 'Edit customer' : (isEdit ? 'Edit member' : 'Add member')}
              <IconButton aria-label="Close" onClick={onClose} disabled={saving} size="small">
                <CloseIcon />
              </IconButton>
            </DialogTitle>
            <form onSubmit={handleSubmit} noValidate>
              <DialogContent>
                <Stack spacing={2}>
                  <UserPhotoUpload
                    value={values.photoURL}
                    previewFile={values.photoFile}
                    onChange={({ photoFile }) => setFieldValue('photoFile', photoFile)}
                    disabled={saving}
                    optional={isEdit}
                  />

                  <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
                    <TextField
                      label="First name"
                      name="firstName"
                      size="small"
                      fullWidth
                      value={values.firstName}
                      onChange={lettersOnlyNameChange(handleChange)}
                      onBlur={handleBlur}
                      error={touched.firstName && Boolean(errors.firstName)}
                      helperText={touched.firstName && errors.firstName}
                      disabled={saving}
                      inputProps={{ maxLength: STAFF_NAME_MAX }}
                    />
                    <TextField
                      label="Middle name"
                      name="middleName"
                      size="small"
                      fullWidth
                      value={values.middleName}
                      onChange={lettersOnlyNameChange(handleChange)}
                      onBlur={handleBlur}
                      error={touched.middleName && Boolean(errors.middleName)}
                      helperText={touched.middleName && errors.middleName}
                      disabled={saving}
                      inputProps={{ maxLength: STAFF_NAME_MAX }}
                    />
                    <TextField
                      label="Last name"
                      name="lastName"
                      size="small"
                      fullWidth
                      value={values.lastName}
                      onChange={lettersOnlyNameChange(handleChange)}
                      onBlur={handleBlur}
                      error={touched.lastName && Boolean(errors.lastName)}
                      helperText={touched.lastName && errors.lastName}
                      disabled={saving}
                      inputProps={{ maxLength: STAFF_NAME_MAX }}
                    />
                  </Stack>

                  <TextField
                    label="Email"
                    name="email"
                    type="email"
                    size="small"
                    required
                    fullWidth
                    value={values.email}
                    onChange={handleChange}
                    onBlur={handleBlur}
                    error={touched.email && Boolean(errors.email)}
                    helperText={
                      (touched.email && errors.email) || (isEdit ? 'Email cannot be changed here' : undefined)
                    }
                    disabled={saving || isEdit}
                  />

                  {!isEdit && !isCustomer && !(omitDoctorPassword && isDoctorRole(values.role)) && (
                    <>
                      <PasswordField
                        label="Password"
                        name="password"
                        size="small"
                        required
                        fullWidth
                        value={values.password}
                        onChange={handleChange}
                        onBlur={handleBlur}
                        error={touched.password && Boolean(errors.password)}
                        helperText={(touched.password && errors.password) || 'At least 6 characters'}
                        disabled={saving}
                        autoComplete="new-password"
                      />
                      <PasswordField
                        label="Confirm password"
                        name="confirmPassword"
                        size="small"
                        required
                        fullWidth
                        value={values.confirmPassword}
                        onChange={handleChange}
                        onBlur={handleBlur}
                        error={touched.confirmPassword && Boolean(errors.confirmPassword)}
                        helperText={touched.confirmPassword && errors.confirmPassword}
                        disabled={saving}
                        autoComplete="new-password"
                      />
                    </>
                  )}

                  {isCustomer ? (
                    <FormControlLabel
                      control={(
                        <Switch
                          size="small"
                          checked={Boolean(values.isVip)}
                          onChange={(event) => setFieldValue('isVip', event.target.checked)}
                          disabled={saving}
                        />
                      )}
                      label={(
                        <Box>
                          <Typography variant="body2" fontWeight={600}>VIP customer</Typography>
                          <Typography variant="caption" color="text.secondary">
                            VIP customers get ₱100 off at Point of Sale
                          </Typography>
                        </Box>
                      )}
                      sx={{ ml: 0, alignItems: 'flex-start' }}
                    />
                  ) : (
                    <TextField
                      label="Role"
                      name="role"
                      select
                      size="small"
                      required
                      fullWidth
                      value={values.role}
                      onChange={(event) => {
                        handleChange(event);
                        if (!isDoctorRole(event.target.value)) {
                          setFieldValue('specialties', []);
                        } else if (omitDoctorPassword) {
                          setFieldValue('password', '');
                          setFieldValue('confirmPassword', '');
                        }
                      }}
                      onBlur={handleBlur}
                      error={touched.role && Boolean(errors.role)}
                      helperText={touched.role && errors.role}
                      disabled={saving}
                    >
                      {roleOptions.map((role) => (
                        <MenuItem key={role.value} value={role.value}>
                          {role.label}
                        </MenuItem>
                      ))}
                    </TextField>
                  )}

                  {!isCustomer && isDoctorRole(values.role) && (
                    <Autocomplete
                      multiple
                      freeSolo
                      options={mergedSpecialtyOptions}
                      value={values.specialties}
                      loading={specialtiesLoading}
                      disabled={saving}
                      onChange={(_, nextValue) => {
                        const specialties = nextValue
                          .map((item) => String(item || '').trim())
                          .filter(Boolean);
                        setFieldValue('specialties', specialties);
                      }}
                      onBlur={() => setFieldTouched('specialties', true)}
                      renderTags={(selected, getTagProps) =>
                        selected.map((option, index) => (
                          <Chip
                            {...getTagProps({ index })}
                            key={option}
                            label={option}
                            size="small"
                          />
                        ))
                      }
                      renderInput={(params) => (
                        <TextField
                          {...params}
                          label="Specialties"
                          size="small"
                          error={touched.specialties && Boolean(errors.specialties)}
                          helperText={
                            (touched.specialties && errors.specialties)
                            || 'Select or type specialties, e.g. Dermatology, Aesthetic Medicine'
                          }
                          placeholder="Add specialty"
                          inputProps={{
                            ...params.inputProps,
                            required: false,
                          }}
                        />
                      )}
                    />
                  )}

                  {!isCustomer && (
                    <>
                      <FormControlLabel
                        control={
                          <Switch
                            size="small"
                            checked={Boolean(values.showOnLandingPage)}
                            onChange={(event) => setFieldValue('showOnLandingPage', event.target.checked)}
                            disabled={saving}
                          />
                        }
                        label={
                          <Typography variant="body2">Display on landing page</Typography>
                        }
                        sx={{ ml: 0 }}
                      />

                      {values.showOnLandingPage && (
                        <TextField
                          label="Landing page description"
                          name="landingDescription"
                          size="small"
                          fullWidth
                          multiline
                          minRows={2}
                          value={values.landingDescription}
                          onChange={handleChange}
                          onBlur={handleBlur}
                          error={touched.landingDescription && Boolean(errors.landingDescription)}
                          helperText={touched.landingDescription && errors.landingDescription}
                          disabled={saving}
                          placeholder="Short bio shown on the landing page (optional)"
                        />
                      )}
                    </>
                  )}
                </Stack>
              </DialogContent>
              <DialogActions sx={{ px: 3, pb: 2.5, justifyContent: 'space-between' }}>
                <Box>
                  {!isCustomer && isEdit && isDoctorRole(values.role) && onSetAvailability ? (
                    <Button
                      onClick={() => onSetAvailability(initialValues)}
                      disabled={saving}
                    >
                      Set availability
                    </Button>
                  ) : null}
                </Box>
                <Stack direction="row" spacing={1}>
                  <Button onClick={onClose} disabled={saving}>
                    Cancel
                  </Button>
                  <Button type="submit" variant="contained" disabled={saving || isSubmitting}>
                    {saving ? 'Saving…' : isEdit ? 'Save' : 'Add'}
                  </Button>
                </Stack>
              </DialogActions>
            </form>
          </>
        )}
      </Formik>
      )}
    </Dialog>
  );
}

UserFormDialog.propTypes = {
  open: PropTypes.bool.isRequired,
  initialValues: PropTypes.object,
  onClose: PropTypes.func.isRequired,
  onSubmit: PropTypes.func.isRequired,
  onSetAvailability: PropTypes.func,
  saving: PropTypes.bool,
  roles: PropTypes.array,
  variant: PropTypes.oneOf(['staff', 'customer']),
};

export default UserFormDialog;
