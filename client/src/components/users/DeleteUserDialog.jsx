import {
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  Typography,
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import DeleteOutline from '@mui/icons-material/DeleteOutline';
import PropTypes from 'prop-types';
import { formatUserName } from '../../api/users';

function DeleteUserDialog({
  open,
  user,
  onClose,
  onConfirm,
  deleting = false,
  variant = 'user',
}) {
  const name = formatUserName(user);
  const entityLabel = variant === 'customer' ? 'customer' : (variant === 'member' ? 'member' : 'user');
  const listLabel = variant === 'customer' ? 'customers' : (variant === 'member' ? 'members' : 'users');

  return (
    <Dialog open={open} onClose={deleting ? undefined : onClose} maxWidth="xs" fullWidth>
      <DialogTitle sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', pr: 1 }}>
        Delete {entityLabel}?
        <IconButton aria-label="Close" onClick={onClose} disabled={deleting} size="small">
          <CloseIcon />
        </IconButton>
      </DialogTitle>
      <DialogContent>
        <Typography variant="body2" color="text.secondary">
          Remove <strong>{name}</strong> from the {listLabel} list? This cannot be undone.
        </Typography>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5 }}>
        <Button onClick={onClose} disabled={deleting}>
          Cancel
        </Button>
        <Button
          variant="contained"
          color="error"
          startIcon={<DeleteOutline />}
          onClick={onConfirm}
          disabled={deleting}
        >
          {deleting ? 'Deleting…' : 'Delete'}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

DeleteUserDialog.propTypes = {
  open: PropTypes.bool.isRequired,
  user: PropTypes.object,
  onClose: PropTypes.func.isRequired,
  onConfirm: PropTypes.func.isRequired,
  deleting: PropTypes.bool,
  variant: PropTypes.oneOf(['user', 'member', 'customer']),
};

export default DeleteUserDialog;
