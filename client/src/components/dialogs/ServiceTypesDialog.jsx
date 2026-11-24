import { useEffect, useState } from 'react';
import PropTypes from 'prop-types';
import {
  Alert,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  Stack,
  TextField,
  Typography,
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutline';
import EditOutlinedIcon from '@mui/icons-material/EditOutlined';
import {
  createServiceType,
  deleteServiceType,
  fetchServiceTypes,
  updateServiceType,
} from '../../api/serviceTypes';

function ServiceTypesDialog({ open, onClose, onChanged }) {
  const [types, setTypes] = useState([]);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [name, setName] = useState('');
  const [editingId, setEditingId] = useState('');

  const loadTypes = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchServiceTypes();
      setTypes(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(err.message || 'Failed to load service types');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (!open) return;
    setName('');
    setEditingId('');
    loadTypes();
  }, [open]);

  const handleSubmit = async (event) => {
    event.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Service type name is required');
      return;
    }
    setSaving(true);
    setError('');
    try {
      if (editingId) {
        await updateServiceType(editingId, { name: trimmed });
      } else {
        await createServiceType({ name: trimmed });
      }
      setName('');
      setEditingId('');
      await loadTypes();
      onChanged?.();
    } catch (err) {
      setError(err.message || 'Failed to save service type');
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (type) => {
    setEditingId(type.id);
    setName(type.name || '');
  };

  const handleDelete = async (type) => {
    const confirmed = window.confirm(`Delete service type "${type.name}"?`);
    if (!confirmed) return;
    setSaving(true);
    setError('');
    try {
      await deleteServiceType(type.id);
      if (editingId === type.id) {
        setEditingId('');
        setName('');
      }
      await loadTypes();
      onChanged?.();
    } catch (err) {
      setError(err.message || 'Failed to delete service type');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog open={open} onClose={saving ? undefined : onClose} fullWidth maxWidth="sm">
      <DialogTitle sx={{ pr: 6 }}>
        Service types
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
          Add, edit, or delete types used when creating services.
        </Typography>
        <IconButton
          aria-label="Close"
          onClick={onClose}
          disabled={saving}
          sx={{ position: 'absolute', right: 8, top: 8 }}
        >
          <CloseIcon />
        </IconButton>
      </DialogTitle>
      <DialogContent dividers>
        <Stack spacing={2} component="form" onSubmit={handleSubmit}>
          {error ? <Alert severity="error">{error}</Alert> : null}
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1}>
            <TextField
              size="small"
              label={editingId ? 'Edit type name' : 'New service type'}
              value={name}
              onChange={(event) => setName(event.target.value)}
              disabled={saving || loading}
              fullWidth
              inputProps={{ maxLength: 80 }}
            />
            <Button type="submit" variant="contained" disabled={saving || loading} sx={{ whiteSpace: 'nowrap' }}>
              {editingId ? 'Update' : 'Add type'}
            </Button>
            {editingId ? (
              <Button
                type="button"
                disabled={saving}
                onClick={() => {
                  setEditingId('');
                  setName('');
                }}
              >
                Cancel
              </Button>
            ) : null}
          </Stack>

          <Stack spacing={1}>
            {loading ? (
              <Typography variant="body2" color="text.secondary">Loading…</Typography>
            ) : types.length === 0 ? (
              <Typography variant="body2" color="text.secondary">
                No service types yet. Add one above.
              </Typography>
            ) : (
              types.map((type) => (
                <Stack
                  key={type.id}
                  direction="row"
                  alignItems="center"
                  justifyContent="space-between"
                  spacing={1}
                  sx={{
                    py: 0.75,
                    px: 1,
                    border: '1px solid',
                    borderColor: 'divider',
                    borderRadius: 1,
                  }}
                >
                  <Typography variant="body2" fontWeight={600}>{type.name}</Typography>
                  <Stack direction="row" spacing={0.25}>
                    <IconButton size="small" onClick={() => handleEdit(type)} disabled={saving}>
                      <EditOutlinedIcon fontSize="small" />
                    </IconButton>
                    <IconButton size="small" color="error" onClick={() => handleDelete(type)} disabled={saving}>
                      <DeleteOutlineIcon fontSize="small" />
                    </IconButton>
                  </Stack>
                </Stack>
              ))
            )}
          </Stack>
        </Stack>
      </DialogContent>
      <DialogActions sx={{ px: 3, py: 2 }}>
        <Button onClick={onClose} disabled={saving}>Done</Button>
      </DialogActions>
    </Dialog>
  );
}

ServiceTypesDialog.propTypes = {
  open: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  onChanged: PropTypes.func,
};

export default ServiceTypesDialog;
