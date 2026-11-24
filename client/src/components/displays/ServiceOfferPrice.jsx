import PropTypes from 'prop-types';
import { Stack, Typography } from '@mui/material';
import { formatServiceMoney, getServiceOffer } from '../../api/services';

function ServiceOfferPrice({
  service,
  align = 'flex-start',
  priceColor,
  mutedColor = 'text.secondary',
  priceVariant = 'body2',
  priceSx,
}) {
  const offer = getServiceOffer(service);
  const alignItems = align === 'center' ? 'center' : align === 'flex-end' ? 'flex-end' : 'flex-start';

  return (
    <Stack spacing={0.15} alignItems={alignItems}>
      {offer.promoType ? (
        <Typography
          variant="caption"
          sx={{
            color: priceColor || 'primary.main',
            fontWeight: 700,
            letterSpacing: '0.04em',
            textTransform: 'uppercase',
            lineHeight: 1.2,
          }}
        >
          {offer.promoType}
        </Typography>
      ) : null}
      {offer.promoPrice != null ? (
        <Typography
          variant="caption"
          sx={{ color: mutedColor, textDecoration: 'line-through', lineHeight: 1.2 }}
        >
          {formatServiceMoney(offer.regularPrice)}
        </Typography>
      ) : null}
      <Typography
        variant={priceVariant}
        sx={{ color: priceColor, fontWeight: 700, lineHeight: 1.2, ...priceSx }}
      >
        {formatServiceMoney(offer.salePrice)}
      </Typography>
    </Stack>
  );
}

ServiceOfferPrice.propTypes = {
  service: PropTypes.object.isRequired,
  align: PropTypes.oneOf(['flex-start', 'center', 'flex-end']),
  priceColor: PropTypes.string,
  mutedColor: PropTypes.string,
  priceVariant: PropTypes.string,
  priceSx: PropTypes.object,
};

export default ServiceOfferPrice;
