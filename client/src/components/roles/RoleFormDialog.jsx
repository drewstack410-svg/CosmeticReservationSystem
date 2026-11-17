import { useEffect, useState } from 'react';
import PropTypes from 'prop-types';
import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  TextField,
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import { emptyRoleForm, formatRoleLabel } from '../../api/roles';

function RoleFormDialog({ open, initialValues, onClose, onSubmit, saving = false }) {
  const [name, setName] = useState('');
  const isEdit = Boolean(initialValues?.id);

  useEffect(() => {
    if (!open) return;
    setName(initialValues ? formatRoleLabel(initialValues) : '');
  }, [open, initialValues]);

  const handleSubmit = (event) => {
    event.preventDefault();
    onSubmit({ name: name.trim() });
  };

  const canSubmit = name.trim().length > 0;

  return (
    <Dialog open={open} onClose={saving ? undefined : onClose} maxWidth="xs" fullWidth>
      <DialogTitle sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', pr: 1 }}>
        {isEdit ? 'Edit role' : 'Add role'}
        <IconButton aria-label="Close" onClick={onClose} disabled={saving} size="small">
          <CloseIcon />
        </IconButton>
      </DialogTitle>
      <form onSubmit={handleSubmit}>
        <DialogContent>
          <TextField
            label="Name"
            size="small"
            required
            fullWidth
            autoFocus
            value={name}
            onChange={(event) => setName(event.target.value)}
            disabled={saving}
          />
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}>
          <Button onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" variant="contained" disabled={saving || !canSubmit}>
            {saving ? 'Saving…' : isEdit ? 'Save' : 'Add'}
          </Button>
        </DialogActions>
      </form>
    </Dialog>
  );
}

RoleFormDialog.propTypes = {
  open: PropTypes.bool.isRequired,
  initialValues: PropTypes.object,
  onClose: PropTypes.func.isRequired,
  onSubmit: PropTypes.func.isRequired,
  saving: PropTypes.bool,
};

export default RoleFormDialog;
