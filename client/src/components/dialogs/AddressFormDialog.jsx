import PropTypes from 'prop-types';
import { Formik } from 'formik';
import {
  Box,
  Button,
  Chip,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  FormControlLabel,
  Grid,
  IconButton,
  Stack,
  Switch,
  TextField,
  Typography,
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import { emptyAddress } from '../../utils/addresses';
import { addressValidationSchema } from '../../utils/validation';
import AddressSearchField from '../fields/AddressSearchField';
import GoogleMapPreview from '../previews/GoogleMapPreview';

function AddressFormDialog({
  open,
  initialAddress,
  onClose,
  onSave,
  isOnlyAddress = false,
  isEdit = false,
}) {
  const formInitialValues = initialAddress || emptyAddress({ isDefault: isOnlyAddress });

  const handleFormSubmit = (values) => {
    onSave({
      ...values,
      contactFullName: values.contactFullName.trim(),
      phone: values.phone.trim(),
      streetName: values.streetName.trim(),
      building: values.building.trim(),
      houseNo: values.houseNo.trim(),
      formattedAddress: values.formattedAddress?.trim() || '',
      isDefault: isOnlyAddress ? true : Boolean(values.isDefault),
    });
    onClose();
  };

  return (
    <Dialog open={open} onClose={onClose} maxWidth="lg" fullWidth scroll="body">
      <Formik
        key={initialAddress?.id || 'new'}
        initialValues={formInitialValues}
        validationSchema={addressValidationSchema}
        onSubmit={handleFormSubmit}
      >
        {({
          values,
          errors,
          touched,
          handleChange,
          handleBlur,
          handleSubmit,
          isSubmitting,
          setFieldValue,
          setTouched,
        }) => {
          const applySearchedAddress = (parsed) => {
            if (!parsed) return;

            const fields = {
              streetName: parsed.streetName || values.streetName,
              building: parsed.building || values.building,
              houseNo: parsed.houseNo || values.houseNo,
              latitude: parsed.latitude ?? null,
              longitude: parsed.longitude ?? null,
              formattedAddress: parsed.formattedAddress || '',
            };

            Object.entries(fields).forEach(([key, fieldValue]) => {
              setFieldValue(key, fieldValue);
            });

            setTouched({
              ...touched,
              formattedAddress: true,
              streetName: true,
            });
          };

          return (
            <form
              onSubmit={(event) => {
                setTouched({
                  ...touched,
                  formattedAddress: true,
                  contactFullName: true,
                  phone: true,
                  streetName: true,
                });
                handleSubmit(event);
              }}
            >
              <DialogTitle
                sx={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  pr: 1,
                }}
              >
                {isEdit ? 'Edit address' : 'Add address'}
                <IconButton aria-label="Close" onClick={onClose} size="small">
                  <CloseIcon />
                </IconButton>
              </DialogTitle>

              <DialogContent sx={{ overflow: 'visible' }}>
                <Grid container spacing={3} alignItems="stretch">
                  <Grid size={{ xs: 12, md: 6 }}>
                    <Stack spacing={2} sx={{ pt: 0.5 }}>
                      <AddressSearchField
                        onAddressSelect={applySearchedAddress}
                        disabled={isSubmitting}
                        required
                        error={touched.formattedAddress && errors.formattedAddress ? errors.formattedAddress : ''}
                      />

                      <Divider />

                      <Typography variant="subtitle2" fontWeight={600}>
                        Contact & address details
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        Search and select an address, then complete the contact info.
                      </Typography>

                      <TextField
                        fullWidth
                        label="Contact full name"
                        name="contactFullName"
                        size="small"
                        value={values.contactFullName}
                        onChange={handleChange}
                        onBlur={handleBlur}
                        error={touched.contactFullName && Boolean(errors.contactFullName)}
                        helperText={touched.contactFullName && errors.contactFullName}
                        autoComplete="name"
                      />

                      <TextField
                        fullWidth
                        label="Phone number"
                        name="phone"
                        size="small"
                        value={values.phone}
                        onChange={handleChange}
                        onBlur={handleBlur}
                        error={touched.phone && Boolean(errors.phone)}
                        helperText={touched.phone && errors.phone}
                        autoComplete="tel"
                      />

                      <Typography variant="body2" fontWeight={600} sx={{ pt: 0.5 }}>
                        Full address
                      </Typography>

                      <TextField
                        fullWidth
                        label="Street name"
                        name="streetName"
                        size="small"
                        value={values.streetName}
                        onChange={handleChange}
                        onBlur={handleBlur}
                        error={touched.streetName && Boolean(errors.streetName)}
                        helperText={touched.streetName && errors.streetName}
                      />

                      <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
                        <TextField
                          fullWidth
                          label="Building"
                          name="building"
                          size="small"
                          value={values.building}
                          onChange={handleChange}
                          onBlur={handleBlur}
                          error={touched.building && Boolean(errors.building)}
                          helperText={touched.building && errors.building}
                          placeholder="Optional"
                        />
                        <TextField
                          fullWidth
                          label="House no."
                          name="houseNo"
                          size="small"
                          value={values.houseNo}
                          onChange={handleChange}
                          onBlur={handleBlur}
                          error={touched.houseNo && Boolean(errors.houseNo)}
                          helperText={touched.houseNo && errors.houseNo}
                          placeholder="Optional"
                        />
                      </Stack>

                      <Box
                        sx={{
                          p: 1.5,
                          borderRadius: 1,
                          border: '1px solid',
                          borderColor: values.isDefault ? 'primary.main' : 'divider',
                          bgcolor: values.isDefault ? 'action.hover' : 'transparent',
                        }}
                      >
                        <FormControlLabel
                          control={
                            <Switch
                              size="small"
                              checked={Boolean(values.isDefault)}
                              onChange={(event) => setFieldValue('isDefault', event.target.checked)}
                              disabled={isOnlyAddress}
                            />
                          }
                          label={(
                            <Box>
                              <Typography variant="body2" fontWeight={600}>
                                Default address
                              </Typography>
                              <Typography variant="caption" color="text.secondary">
                                {isOnlyAddress
                                  ? 'Your first address is automatically set as default.'
                                  : 'Use this address for deliveries and pickups by default.'}
                              </Typography>
                            </Box>
                          )}
                          sx={{ ml: 0, alignItems: 'flex-start' }}
                        />
                        {values.isDefault && (
                          <Chip label="Default" size="small" color="primary" sx={{ mt: 1 }} />
                        )}
                      </Box>
                    </Stack>
                  </Grid>

                  <Grid size={{ xs: 12, md: 6 }}>
                    <Box
                      sx={{
                        height: '100%',
                        minHeight: { xs: 320, md: 480 },
                        position: { md: 'sticky' },
                        top: 0,
                      }}
                    >
                      <GoogleMapPreview
                        address={{
                          latitude: values.latitude,
                          longitude: values.longitude,
                          formattedAddress: values.formattedAddress,
                          streetName: values.streetName,
                          building: values.building,
                          houseNo: values.houseNo,
                        }}
                      />
                    </Box>
                  </Grid>
                </Grid>
              </DialogContent>

              <DialogActions sx={{ px: 3, pb: 2.5 }}>
                <Button onClick={onClose} disabled={isSubmitting}>
                  Cancel
                </Button>
                <Button type="submit" variant="contained" disabled={isSubmitting}>
                  {isEdit ? 'Save' : 'Add'}
                </Button>
              </DialogActions>
            </form>
          );
        }}
      </Formik>
    </Dialog>
  );
}

AddressFormDialog.propTypes = {
  open: PropTypes.bool.isRequired,
  initialAddress: PropTypes.object,
  onClose: PropTypes.func.isRequired,
  onSave: PropTypes.func.isRequired,
  isOnlyAddress: PropTypes.bool,
  isEdit: PropTypes.bool,
};

export default AddressFormDialog;
