import PropTypes from 'prop-types';
import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  Typography,
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import ServiceOfferPrice from '../displays/ServiceOfferPrice';
import ServiceRatingStars from '../displays/ServiceRatingStars';
import { displayFont } from '../../theme/landing';

function availNowButtonSx(colors) {
  return {
    background: `${colors.ctaBg} !important`,
    backgroundImage: 'none !important',
    color: `${colors.ctaText} !important`,
    borderRadius: 0,
    px: 3,
    py: 1.1,
    letterSpacing: '0.1em',
    textTransform: 'uppercase',
    fontSize: '0.75rem',
    fontWeight: 500,
    boxShadow: 'none !important',
    '&:hover': {
      background: `${colors.ctaHover} !important`,
      backgroundImage: 'none !important',
      boxShadow: `0 8px 24px ${colors.charcoal}2e !important`,
    },
  };
}

function ServiceDetailDialog({ open, service, colors, onClose, onAvailNow }) {
  if (!service) return null;

  const hasImage = Boolean(service.imageUrl);
  const description = service.description?.trim()
    || 'Professional aesthetic care tailored to you.';

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="sm"
      fullWidth
      PaperProps={{
        sx: {
          borderRadius: 0,
          border: '1px solid',
          borderColor: colors.divider,
        },
      }}
    >
      <DialogTitle
        sx={{
          m: 0,
          p: 2,
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          gap: 1,
        }}
      >
        <Box>
          <Typography
            sx={{
              fontFamily: displayFont,
              fontSize: { xs: '1.5rem', sm: '1.65rem' },
              color: colors.charcoal,
              lineHeight: 1.2,
            }}
          >
            {service.name}
          </Typography>
          <Box sx={{ mt: 0.75 }}>
            <ServiceRatingStars
              service={service}
              colors={colors}
              align="left"
              size="medium"
            />
          </Box>
          <ServiceOfferPrice
            service={service}
            priceColor={colors.roseGold}
            mutedColor={colors.muted}
            priceSx={{ mt: 0.25, fontSize: '1rem' }}
          />
        </Box>
        <IconButton aria-label="Close service details" onClick={onClose} sx={{ color: colors.muted }}>
          <CloseIcon />
        </IconButton>
      </DialogTitle>

      <DialogContent dividers sx={{ p: 0, borderColor: colors.divider }}>
        {hasImage && (
          <Box
            component="img"
            src={service.imageUrl}
            alt={service.name}
            sx={{
              width: '100%',
              height: { xs: 200, sm: 240 },
              objectFit: 'cover',
              display: 'block',
            }}
          />
        )}
        <Box sx={{ p: { xs: 2.5, sm: 3 } }}>
          <Typography
            variant="body1"
            sx={{ color: colors.muted, lineHeight: 1.85, fontSize: '0.95rem' }}
          >
            {description}
          </Typography>
        </Box>
      </DialogContent>

      <DialogActions sx={{ px: 3, py: 2, gap: 1 }}>
        <Button onClick={onClose} color="inherit">
          Close
        </Button>
        <Button
          variant="contained"
          disableElevation
          onClick={() => onAvailNow(service)}
          sx={availNowButtonSx(colors)}
        >
          Avail now
        </Button>
      </DialogActions>
    </Dialog>
  );
}

ServiceDetailDialog.propTypes = {
  open: PropTypes.bool.isRequired,
  service: PropTypes.object,
  colors: PropTypes.object.isRequired,
  onClose: PropTypes.func.isRequired,
  onAvailNow: PropTypes.func.isRequired,
};

export default ServiceDetailDialog;
