import PropTypes from 'prop-types';
import {
  Box,
  Button,
  Card,
  CardActionArea,
  CardActions,
  CardContent,
  Typography,
} from '@mui/material';
import ServiceOfferPrice from '../displays/ServiceOfferPrice';
import ServiceRatingStars from '../displays/ServiceRatingStars';
import { displayFont } from '../../theme/landing';

function availNowButtonSx(colors) {
  return {
    background: `${colors.ctaBg} !important`,
    backgroundImage: 'none !important',
    color: `${colors.ctaText} !important`,
    borderRadius: 0,
    px: 2.5,
    py: 0.9,
    letterSpacing: '0.08em',
    textTransform: 'uppercase',
    fontSize: '0.7rem',
    fontWeight: 500,
    boxShadow: 'none !important',
    '&:hover': {
      background: `${colors.ctaHover} !important`,
      backgroundImage: 'none !important',
      boxShadow: `0 8px 24px ${colors.charcoal}2e !important`,
    },
  };
}

function ServiceLandingCard({
  service,
  icon: Icon,
  colors,
  elegantCard,
  cardPaddingLg,
  onOpen,
  onAvailNow,
}) {
  const hasImage = Boolean(service.imageUrl);

  return (
    <Card
      elevation={0}
      sx={{ ...elegantCard, height: '100%', overflow: 'hidden', display: 'flex', flexDirection: 'column' }}
    >
      <CardActionArea onClick={() => onOpen(service)} sx={{ flexGrow: 1 }}>
        {hasImage ? (
          <Box
            component="img"
            src={service.imageUrl}
            alt={service.name}
            sx={{
              width: '100%',
              height: 180,
              objectFit: 'cover',
              display: 'block',
            }}
          />
        ) : null}
        <CardContent sx={{ p: cardPaddingLg, textAlign: 'center' }}>
          {!hasImage && (
            <Box
              sx={{
                width: 52,
                height: 52,
                mx: 'auto',
                mb: 2.5,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                border: '1px solid',
                borderColor: colors.divider,
                borderRadius: '50%',
                color: colors.roseGold,
              }}
            >
              <Icon sx={{ fontSize: 26 }} />
            </Box>
          )}
          <Typography
            sx={{
              fontFamily: displayFont,
              fontSize: { xs: '1.35rem', md: '1.45rem' },
              color: colors.charcoal,
              mb: 1,
            }}
          >
            {service.name}
          </Typography>
          <ServiceRatingStars service={service} colors={colors} />
          <ServiceOfferPrice
            service={service}
            align="center"
            priceColor={colors.roseGold}
            mutedColor={colors.muted}
            priceSx={{ fontSize: '0.95rem' }}
          />
        </CardContent>
      </CardActionArea>
      <CardActions sx={{ justifyContent: 'center', px: 2, pb: 2, pt: 0 }}>
        <Button
          variant="contained"
          disableElevation
          fullWidth
          onClick={(event) => {
            event.stopPropagation();
            onAvailNow(service);
          }}
          sx={availNowButtonSx(colors)}
        >
          Avail now
        </Button>
      </CardActions>
    </Card>
  );
}

ServiceLandingCard.propTypes = {
  service: PropTypes.object.isRequired,
  icon: PropTypes.elementType.isRequired,
  colors: PropTypes.object.isRequired,
  elegantCard: PropTypes.object.isRequired,
  cardPaddingLg: PropTypes.oneOfType([PropTypes.number, PropTypes.object]).isRequired,
  onOpen: PropTypes.func.isRequired,
  onAvailNow: PropTypes.func.isRequired,
};

export default ServiceLandingCard;
