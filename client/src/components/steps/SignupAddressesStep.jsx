import { useState } from 'react';
import PropTypes from 'prop-types';
import {
  Alert,
  Box,
  Button,
  Chip,
  IconButton,
  Paper,
  Stack,
  Tooltip,
  Typography,
} from '@mui/material';
import { Add, DeleteOutline, EditOutlined, LocationOn } from '@mui/icons-material';
import AddressFormDialog from '../dialogs/AddressFormDialog';
import {
  createAddressId,
  emptyAddress,
  ensureSingleDefault,
  formatAddressLocation,
} from '../../utils/addresses';
import { palette } from '../../theme/colors';

function SignupAddressesStep({ addresses, onChange, error }) {
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingAddress, setEditingAddress] = useState(null);

  const handleAdd = () => {
    setEditingAddress(emptyAddress({
      isDefault: addresses.length === 0,
    }));
    setDialogOpen(true);
  };

  const handleEdit = (address) => {
    setEditingAddress({ ...address });
    setDialogOpen(true);
  };

  const handleDelete = (addressId) => {
    const next = addresses.filter((item) => item.id !== addressId);
    onChange(ensureSingleDefault(next));
  };

  const handleSave = (address) => {
    const exists = addresses.some((item) => item.id === address.id);
    let next;

    if (exists) {
      next = addresses.map((item) => (item.id === address.id ? address : item));
    } else {
      next = [...addresses, { ...address, id: address.id || createAddressId() }];
    }

    if (address.isDefault) {
      next = next.map((item) => ({
        ...item,
        isDefault: item.id === address.id,
      }));
    }

    onChange(ensureSingleDefault(next));
    setDialogOpen(false);
    setEditingAddress(null);
  };

  const handleSetDefault = (addressId) => {
    onChange(
      addresses.map((item) => ({
        ...item,
        isDefault: item.id === addressId,
      })),
    );
  };

  return (
    <Box>
      <Typography variant="subtitle1" fontWeight={600} sx={{ mb: 0.5 }}>
        Your addresses
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        Add delivery or pickup addresses. You can update these later from your profile.
      </Typography>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      <Stack spacing={1.5} sx={{ mb: 2 }}>
        {addresses.length === 0 ? (
          <Paper
            variant="outlined"
            sx={{
              p: 2.5,
              borderColor: palette.border,
              bgcolor: palette.paper,
              textAlign: 'center',
            }}
          >
            <LocationOn color="action" sx={{ mb: 1 }} />
            <Typography variant="body2" color="text.secondary">
              No addresses yet. Add at least one to continue.
            </Typography>
          </Paper>
        ) : (
          addresses.map((address) => (
            <Paper
              key={address.id}
              variant="outlined"
              sx={{
                p: 2,
                borderColor: address.isDefault ? 'primary.main' : palette.border,
                bgcolor: palette.paper,
              }}
            >
              <Stack direction="row" spacing={1.5} alignItems="flex-start">
                <LocationOn color="primary" sx={{ mt: 0.25 }} />
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" sx={{ mb: 0.5 }}>
                    <Typography variant="subtitle2" fontWeight={600}>
                      {address.contactFullName || 'Contact'}
                    </Typography>
                    {address.isDefault && (
                      <Chip label="Default" size="small" color="primary" />
                    )}
                  </Stack>
                  {address.phone && (
                    <Typography variant="body2" color="text.secondary" sx={{ mb: 0.25 }}>
                      {address.phone}
                    </Typography>
                  )}
                  <Typography variant="body2" color="text.secondary">
                    {formatAddressLocation(address)}
                  </Typography>
                  {!address.isDefault && addresses.length > 1 && (
                    <Button
                      size="small"
                      sx={{ mt: 1, px: 0 }}
                      onClick={() => handleSetDefault(address.id)}
                    >
                      Set as default
                    </Button>
                  )}
                </Box>
                <Stack direction="row" spacing={0.5}>
                  <Tooltip title="Edit">
                    <IconButton size="small" onClick={() => handleEdit(address)}>
                      <EditOutlined fontSize="small" />
                    </IconButton>
                  </Tooltip>
                  <Tooltip title="Delete">
                    <IconButton
                      size="small"
                      color="error"
                      onClick={() => handleDelete(address.id)}
                    >
                      <DeleteOutline fontSize="small" />
                    </IconButton>
                  </Tooltip>
                </Stack>
              </Stack>
            </Paper>
          ))
        )}
      </Stack>

      <Button
        variant="outlined"
        startIcon={<Add />}
        onClick={handleAdd}
        fullWidth
      >
        Add address
      </Button>

      <AddressFormDialog
        open={dialogOpen}
        initialAddress={editingAddress}
        onClose={() => {
          setDialogOpen(false);
          setEditingAddress(null);
        }}
        onSave={handleSave}
        isOnlyAddress={addresses.length === 0}
        isEdit={Boolean(
          editingAddress && addresses.some((item) => item.id === editingAddress.id),
        )}
      />
    </Box>
  );
}

SignupAddressesStep.propTypes = {
  addresses: PropTypes.arrayOf(PropTypes.object).isRequired,
  onChange: PropTypes.func.isRequired,
  error: PropTypes.string,
};

export default SignupAddressesStep;
