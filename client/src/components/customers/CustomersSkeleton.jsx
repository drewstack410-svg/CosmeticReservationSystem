import { Box, Paper, Skeleton, Stack } from '@mui/material';
import ResponsiveTableCardsSkeleton from '../common/ResponsiveTableCardsSkeleton';
import { palette } from '../../theme/colors';

function CustomersSkeleton() {
  return (
    <Box aria-busy="true" aria-label="Loading customers">
      <Paper
        variant="outlined"
        sx={{ p: 2, mb: 2, borderColor: palette.border, bgcolor: palette.paper }}
      >
        <Skeleton variant="text" width={120} height={32} />
        <Skeleton variant="text" width={{ xs: '100%', sm: 360 }} height={22} sx={{ mb: 2 }} />
        <Stack direction={{ xs: 'column', md: 'row' }} spacing={1.5}>
          <Skeleton variant="rounded" height={40} sx={{ flex: 1 }} />
          <Skeleton variant="rounded" width={150} height={40} sx={{ display: { xs: 'none', md: 'block' } }} />
          <Skeleton variant="rounded" width={160} height={40} sx={{ display: { xs: 'none', md: 'block' } }} />
          <Skeleton variant="rounded" width={170} height={40} sx={{ display: { xs: 'none', md: 'block' } }} />
        </Stack>
      </Paper>

      <ResponsiveTableCardsSkeleton rowCount={6} columnCount={4} />
    </Box>
  );
}

export default CustomersSkeleton;
