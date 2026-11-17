import PropTypes from 'prop-types';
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
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline';
import ErrorOutlineIcon from '@mui/icons-material/ErrorOutline';
import InfoOutlinedIcon from '@mui/icons-material/InfoOutlined';
import WarningAmberOutlinedIcon from '@mui/icons-material/WarningAmberOutlined';

const SEVERITY_META = {
  success: {
    title: 'Success',
    color: 'success.main',
    Icon: CheckCircleOutlineIcon,
  },
  error: {
    title: 'Error',
    color: 'error.main',
    Icon: ErrorOutlineIcon,
  },
  warning: {
    title: 'Warning',
    color: 'warning.main',
    Icon: WarningAmberOutlinedIcon,
  },
  info: {
    title: 'Notice',
    color: 'info.main',
    Icon: InfoOutlinedIcon,
  },
};

function MessageDialog({
  open,
  message = '',
  severity = 'info',
  title,
  onClose,
  confirmLabel = 'OK',
}) {
  const meta = SEVERITY_META[severity] || SEVERITY_META.info;
  const Icon = meta.Icon;
  const dialogTitle = title || meta.title;

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="xs"
      fullWidth
      aria-labelledby="message-dialog-title"
    >
      <DialogTitle
        id="message-dialog-title"
        sx={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 1,
          pr: 1,
        }}
      >
        <Typography
          component="span"
          sx={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 1,
            fontWeight: 600,
            color: meta.color,
          }}
        >
          <Icon fontSize="small" />
          {dialogTitle}
        </Typography>
        <IconButton aria-label="Close" onClick={onClose} size="small">
          <CloseIcon fontSize="small" />
        </IconButton>
      </DialogTitle>
      <DialogContent>
        <Typography variant="body2" color="text.secondary" sx={{ whiteSpace: 'pre-wrap' }}>
          {message}
        </Typography>
      </DialogContent>
      <DialogActions sx={{ px: 3, pb: 2.5 }}>
        <Button variant="contained" onClick={onClose} autoFocus>
          {confirmLabel}
        </Button>
      </DialogActions>
    </Dialog>
  );
}

MessageDialog.propTypes = {
  open: PropTypes.bool.isRequired,
  message: PropTypes.node,
  severity: PropTypes.oneOf(['success', 'error', 'warning', 'info']),
  title: PropTypes.string,
  onClose: PropTypes.func.isRequired,
  confirmLabel: PropTypes.string,
};

export default MessageDialog;
