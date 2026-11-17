import PropTypes from 'prop-types';
import { Box, Paper, Skeleton, Stack } from '@mui/material';

function ServiceCardSkeleton() {
  return (
    <Paper
      elevation={0}
      sx={{
        width: { xs: 280, sm: 300 },
        flex: '0 0 auto',
        overflow: 'hidden',
        border: '1px solid',
        borderColor: 'divider',
      }}
    >
      <Skeleton variant="rectangular" height={180} />
      <Box sx={{ p: 3, textAlign: 'center' }}>
        <Skeleton variant="text" width="72%" sx={{ mx: 'auto', mb: 1.5 }} height={32} />
        <Skeleton variant="text" width="42%" sx={{ mx: 'auto', mb: 2 }} height={24} />
        <Skeleton variant="rounded" height={36} sx={{ borderRadius: 0 }} />
      </Box>
    </Paper>
  );
}

function ServicesCarouselSkeleton({ count = 4 }) {
  return (
    <Box
      sx={{
        display: 'flex',
        gap: { xs: 2, sm: 3, md: 4 },
        justifyContent: 'center',
        overflow: 'hidden',
        py: 0.5,
      }}
    >
      {Array.from({ length: count }, (_, index) => (
        <ServiceCardSkeleton key={index} />
      ))}
    </Box>
  );
}

ServicesCarouselSkeleton.propTypes = {
  count: PropTypes.number,
};

export default ServicesCarouselSkeleton;
