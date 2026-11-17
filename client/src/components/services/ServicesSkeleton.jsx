import { Box, Skeleton, Stack } from '@mui/material';
import ResponsiveTableCardsSkeleton from '../common/ResponsiveTableCardsSkeleton';

function ServicesSkeleton() {
  return (
    <Box>
      <Stack
        direction={{ xs: 'column', sm: 'row' }}
        justifyContent="space-between"
        alignItems={{ xs: 'stretch', sm: 'center' }}
        spacing={2}
        sx={{ mb: 3 }}
      >
        <Box sx={{ flex: 1 }}>
          <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 0.5 }}>
            <Skeleton variant="circular" width={24} height={24} />
            <Skeleton variant="text" width={100} height={36} />
          </Stack>
          <Skeleton variant="text" width={{ xs: '100%', sm: 420 }} height={22} />
        </Box>
        <Skeleton variant="rounded" width={132} height={36} />
      </Stack>

      <ResponsiveTableCardsSkeleton rowCount={5} columnCount={8} />
    </Box>
  );
}

export default ServicesSkeleton;
