import { Box, Paper, Skeleton, Stack } from '@mui/material';
import { palette } from '../../theme/colors';

function AppointmentsSkeleton() {
  return (
    <Stack spacing={2}>
      <Stack direction={{ xs: 'column', md: 'row' }} spacing={1.5}>
        <Skeleton variant="rounded" height={40} sx={{ flex: 1 }} />
        <Skeleton variant="rounded" width={160} height={40} />
        <Skeleton variant="rounded" width={160} height={40} />
        <Skeleton variant="rounded" width={160} height={40} />
      </Stack>
      <Paper
        variant="outlined"
        sx={{ borderColor: palette.border, bgcolor: palette.paper, borderRadius: 2, p: 2 }}
      >
        {[1, 2, 3, 4, 5].map((row) => (
          <Stack key={row} direction="row" spacing={2} sx={{ py: 1.5 }}>
            <Skeleton variant="rounded" width="18%" height={24} />
            <Skeleton variant="rounded" width="16%" height={24} />
            <Skeleton variant="rounded" width="14%" height={24} />
            <Skeleton variant="rounded" width="12%" height={24} />
            <Skeleton variant="rounded" width="10%" height={24} />
            <Box sx={{ flex: 1 }} />
            <Skeleton variant="rounded" width={88} height={32} />
          </Stack>
        ))}
      </Paper>
    </Stack>
  );
}

export default AppointmentsSkeleton;
