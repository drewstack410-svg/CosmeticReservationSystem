import { useEffect, useMemo, useState } from 'react';
import PropTypes from 'prop-types';
import {
  Alert,
  Box,
  Button,
  Checkbox,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  FormControlLabel,
  List,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  Stack,
  Switch,
  TextField,
  Typography,
} from '@mui/material';
import { formatServiceMoney, isServiceArchived } from '../../api/services';

const emptyForm = {
  promoType: '',
  promoPrice: '',
  applyAll: true,
  notifyClients: true,
  clearPromo: false,
};

function BulkPromoDialog({
  open,
  services,
  saving,
  onClose,
  onSubmit,
}) {
  const [values, setValues] = useState(emptyForm);
  const [selectedIds, setSelectedIds] = useState([]);
  const [errors, setErrors] = useState({});

  const activeServices = useMemo(
    () => (services || []).filter((service) => !isServiceArchived(service) && service.active !== false),
    [services],
  );

  useEffect(() => {
    if (!open) return;
    setValues(emptyForm);
    setSelectedIds(activeServices.map((service) => service.id));
    setErrors({});
  }, [open, activeServices]);

  const toggleId = (id) => {
    setSelectedIds((prev) => (
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    ));
  };

  const handleSubmit = () => {
    const nextErrors = {};
    const promoType = values.promoType.trim();
    const promoPrice = values.promoPrice === '' ? null : Number(values.promoPrice);

    if (!values.clearPromo) {
      if (!promoType && (promoPrice == null || Number.isNaN(promoPrice))) {
        nextErrors.promoType = 'Enter a promo type and/or promo price';
      }
      if (values.promoPrice !== '' && (promoPrice == null || Number.isNaN(promoPrice) || promoPrice < 0)) {
        nextErrors.promoPrice = 'Enter a valid promo price (0 or greater)';
      }
      if (promoType.length > 80) {
        nextErrors.promoType = 'Promo type must be less than 80 characters';
      }
    }

    if (!values.applyAll && selectedIds.length === 0) {
      nextErrors.services = 'Select at least one service';
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    onSubmit({
      serviceIds: values.applyAll ? 'all' : selectedIds,
      promoType: values.clearPromo ? '' : promoType,
      promoPrice: values.clearPromo
        ? null
        : (promoPrice != null && Number.isFinite(promoPrice) ? promoPrice : null),
      clearPromo: values.clearPromo,
      notify: values.notifyClients && !values.clearPromo,
    });
  };

  return (
    <Dialog open={open} onClose={saving ? undefined : onClose} fullWidth maxWidth="sm">
      <DialogTitle>Set promo for services</DialogTitle>
      <DialogContent dividers>
        <Stack spacing={2}>
          <Typography variant="body2" color="text.secondary">
            Apply one promo to many services at once. Clients with the app get an FCM push when you publish a promo.
          </Typography>

          <FormControlLabel
            control={(
              <Switch
                checked={values.clearPromo}
                onChange={(event) => setValues((prev) => ({
                  ...prev,
                  clearPromo: event.target.checked,
                  notifyClients: event.target.checked ? false : prev.notifyClients,
                }))}
                disabled={saving}
              />
            )}
            label="Clear promo instead"
          />

          {!values.clearPromo && (
            <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
              <TextField
                label="Promo type"
                value={values.promoType}
                onChange={(event) => setValues((prev) => ({ ...prev, promoType: event.target.value }))}
                error={Boolean(errors.promoType)}
                helperText={errors.promoType || 'e.g. Summer sale, VIP week'}
                inputProps={{ maxLength: 80 }}
                disabled={saving}
                fullWidth
              />
              <TextField
                label="Promo price (PHP)"
                value={values.promoPrice}
                onChange={(event) => setValues((prev) => ({ ...prev, promoPrice: event.target.value }))}
                error={Boolean(errors.promoPrice)}
                helperText={errors.promoPrice || 'Optional sale price applied to each selected service'}
                type="number"
                inputProps={{ min: 0, step: '0.01' }}
                disabled={saving}
                fullWidth
              />
            </Stack>
          )}

          <FormControlLabel
            control={(
              <Switch
                checked={values.applyAll}
                onChange={(event) => setValues((prev) => ({ ...prev, applyAll: event.target.checked }))}
                disabled={saving}
              />
            )}
            label={`All active services (${activeServices.length})`}
          />

          {!values.applyAll && (
            <Box>
              {errors.services && (
                <Alert severity="error" sx={{ mb: 1 }}>{errors.services}</Alert>
              )}
              <List dense sx={{ maxHeight: 240, overflow: 'auto', border: 1, borderColor: 'divider', borderRadius: 1 }}>
                {activeServices.map((service) => {
                  const checked = selectedIds.includes(service.id);
                  return (
                    <ListItemButton
                      key={service.id}
                      dense
                      disabled={saving}
                      onClick={() => toggleId(service.id)}
                    >
                      <ListItemIcon sx={{ minWidth: 36 }}>
                        <Checkbox edge="start" checked={checked} tabIndex={-1} disableRipple />
                      </ListItemIcon>
                      <ListItemText
                        primary={service.name}
                        secondary={`${formatServiceMoney(service.amount)}${service.specialty ? ` · ${service.specialty}` : ''}`}
                      />
                    </ListItemButton>
                  );
                })}
              </List>
            </Box>
          )}

          {!values.clearPromo && (
            <FormControlLabel
              control={(
                <Switch
                  checked={values.notifyClients}
                  onChange={(event) => setValues((prev) => ({
                    ...prev,
                    notifyClients: event.target.checked,
                  }))}
                  disabled={saving}
                />
              )}
              label="Notify all clients (push + in-app)"
            />
          )}
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, py: 2 }}>
        <Button onClick={onClose} disabled={saving}>Cancel</Button>
        <Button variant="contained" onClick={handleSubmit} disabled={saving}>
          {saving ? 'Saving…' : (values.clearPromo ? 'Clear promos' : 'Apply promo')}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

BulkPromoDialog.propTypes = {
  open: PropTypes.bool.isRequired,
  services: PropTypes.arrayOf(PropTypes.object),
  saving: PropTypes.bool,
  onClose: PropTypes.func.isRequired,
  onSubmit: PropTypes.func.isRequired,
};

BulkPromoDialog.defaultProps = {
  services: [],
  saving: false,
};

export default BulkPromoDialog;
