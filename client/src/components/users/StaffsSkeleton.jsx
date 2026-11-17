import { Box, Paper, Skeleton, Stack } from '@mui/material';
import ResponsiveTableCardsSkeleton from '../common/ResponsiveTableCardsSkeleton';
import { palette } from '../../theme/colors';

function StaffsSkeleton() {
  return (
    <Box aria-busy="true" aria-label="Loading members list">
      <Paper
        variant="outlined"
        sx={{
          p: 2,
          mb: 2,
          borderColor: palette.border,
          bgcolor: palette.paper,
        }}
      >
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          spacing={1.5}
          alignItems={{ sm: 'center' }}
          justifyContent="space-between"
          sx={{ mb: 2 }}
        >
          <Box sx={{ width: '100%' }}>
            <Skeleton variant="text" width={80} height={32} />
            <Skeleton variant="text" width={{ xs: '100%', sm: 320 }} height={22} />
          </Box>
          <Skeleton variant="rounded" width={108} height={32} />
        </Stack>
        <Stack direction={{ xs: 'column', md: 'row' }} spacing={1.5}>
          <Skeleton variant="rounded" height={40} sx={{ flex: 1 }} />
          <Skeleton variant="rounded" width={180} height={40} sx={{ display: { xs: 'none', md: 'block' } }} />
        </Stack>
      </Paper>

      <ResponsiveTableCardsSkeleton rowCount={5} columnCount={3} />
    </Box>
  );
}

export default StaffsSkeleton;
