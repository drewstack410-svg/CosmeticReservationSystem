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
import ArchiveOutlined from '@mui/icons-material/ArchiveOutlined';
import DeleteOutline from '@mui/icons-material/DeleteOutline';
import UnarchiveOutlined from '@mui/icons-material/UnarchiveOutlined';
import PropTypes from 'prop-types';

function BulkDeleteDialog({
  open,
  count,
  entityLabel,
  onClose,
  onConfirm,
  deleting = false,
  mode = 'delete',
}) {
  const label = count === 1 ? entityLabel : `${entityLabel}s`;
  const isArchive = mode === 'archive';
  const isRestore = mode === 'restore';

  const title = isArchive
    ? `Archive ${count === 1 ? entityLabel : `${count} ${label}`}?`
    : isRestore
      ? `Restore ${count === 1 ? entityLabel : `${count} ${label}`}?`
      : `Delete ${count === 1 ? entityLabel : `${count} ${label}`}?`;

  const body = isArchive
    ? count === 1
      ? `Move this ${entityLabel} to the archive? They will be hidden from the active list and cannot sign in until restored.`
      : `Move ${count} selected ${label} to the archive? They will be hidden from the active list and cannot sign in until restored.`
    : isRestore
      ? count === 1
        ? `Restore this ${entityLabel} to the active members list? They will be able to sign in again.`
        : `Restore ${count} selected ${label} to the active members list? They will be able to sign in again.`
      : count === 1
        ? `Remove this ${entityLabel} from the list? This cannot be undone.`
        : `Remove ${count} selected ${label} from the list? This cannot be undone.`;

  const confirmLabel = deleting
    ? (isArchive ? 'Archiving…' : isRestore ? 'Restoring…' : 'Deleting…')
    : (isArchive
      ? (count === 1 ? 'Archive' : `Archive (${count})`)
      : isRestore
        ? (count === 1 ? 'Restore' : `Restore (${count})`)
        : (count === 1 ? 'Delete' : `Delete (${count})`));

  const ConfirmIcon = isArchive
    ? ArchiveOutlined
    : isRestore
      ? UnarchiveOutlined
      : DeleteOutline;

  return (
    <Dialog open={open} onClose={deleting ? undefined : onClose} maxWidth="xs" fullWidth>
      <DialogTitle sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', pr: 1 }}>
        {title}
        <IconButton aria-label="Close" onClick={onClose} disabled={deleting} size="small">
          <CloseIcon />
        </IconButton>
      </DialogTitle>
      <DialogContent>
        <Typography variant="body2" color="text.secondary">
          {body}
        </Typography>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5 }}>
        <Button onClick={onClose} disabled={deleting}>
          Cancel
        </Button>
        <Button
          variant="contained"
          color={isArchive ? 'warning' : isRestore ? 'primary' : 'error'}
          startIcon={<ConfirmIcon />}
          onClick={onConfirm}
          disabled={deleting}
        >
          {confirmLabel}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

BulkDeleteDialog.propTypes = {
  open: PropTypes.bool.isRequired,
  count: PropTypes.number.isRequired,
  entityLabel: PropTypes.string.isRequired,
  onClose: PropTypes.func.isRequired,
  onConfirm: PropTypes.func.isRequired,
  deleting: PropTypes.bool,
  mode: PropTypes.oneOf(['delete', 'archive', 'restore']),
};

export default BulkDeleteDialog;
