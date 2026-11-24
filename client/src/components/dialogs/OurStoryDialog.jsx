import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Typography,
  Button,
  IconButton,
  Box,
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import PropTypes from 'prop-types';
import { useCompany } from '../../contexts/CompanyProvider';
import RichTextContent from '../RichTextContent';

function OurStoryDialog({ open, onClose }) {
  const { company } = useCompany();

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="md"
      fullWidth
      PaperProps={{
        sx: { borderRadius: 2 },
      }}
    >
      <DialogTitle
        sx={{ m: 0, p: 2, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}
      >
        <Typography variant="h6" fontWeight={600}>
          Our Story
        </Typography>
        <IconButton aria-label="close" onClick={onClose} sx={{ color: 'grey.500' }}>
          <CloseIcon />
        </IconButton>
      </DialogTitle>

      <DialogContent dividers sx={{ p: 0 }}>
        <Box
          component="img"
          src={company.landing?.storyImage || company.storyImage}
          alt={`${company.companyName} story`}
          sx={{
            width: '100%',
            height: { xs: 200, sm: 260 },
            objectFit: 'cover',
            display: 'block',
          }}
        />
        <Box sx={{ p: { xs: 2.5, sm: 3 }, maxHeight: { xs: 280, sm: 360 }, overflowY: 'auto' }}>
          <RichTextContent
            html={company.ourStory}
            sx={{ color: 'text.secondary', fontSize: '1rem' }}
          />
          {company.tagline && (
            <Typography variant="body1" color="text.secondary" fontWeight={500}>
              {company.tagline}
            </Typography>
          )}
        </Box>
      </DialogContent>

      <DialogActions sx={{ px: 3, py: 2 }}>
        <Button onClick={onClose} variant="contained">
          Close
        </Button>
      </DialogActions>
    </Dialog>
  );
}

OurStoryDialog.propTypes = {
  open: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
};

export default OurStoryDialog;
