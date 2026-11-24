import PropTypes from 'prop-types';
import { Box, Rating, Typography } from '@mui/material';

function ServiceRatingStars({
  service,
  colors,
  align = 'center',
  size = 'small',
}) {
  const count = Number(service?.ratingCount) || 0;
  const average = Number(service?.averageRating) || 0;
  if (count <= 0 || average <= 0) return null;

  return (
    <Box
      sx={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: align === 'center' ? 'center' : 'flex-start',
        gap: 0.75,
        mb: 1,
        flexWrap: 'wrap',
      }}
    >
      <Rating
        value={average}
        precision={0.1}
        readOnly
        size={size}
        sx={{
          color: colors?.roseGold || 'warning.main',
          '& .MuiRating-iconEmpty': {
            color: colors?.divider || 'action.disabled',
          },
        }}
      />
      <Typography
        component="span"
        sx={{
          fontSize: '0.75rem',
          color: colors?.muted || 'text.secondary',
          letterSpacing: '0.02em',
        }}
      >
        {average.toFixed(1)}
        {' '}
        (
        {count}
        )
      </Typography>
    </Box>
  );
}

ServiceRatingStars.propTypes = {
  service: PropTypes.object.isRequired,
  colors: PropTypes.object,
  align: PropTypes.oneOf(['left', 'center']),
  size: PropTypes.oneOf(['small', 'medium', 'large']),
};

export default ServiceRatingStars;
