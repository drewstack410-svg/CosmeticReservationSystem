import { Box, Paper, Skeleton, Stack } from '@mui/material';
import { palette } from '../../theme/colors';

function AppointmentDetailSkeleton() {
  return (
    <Stack spacing={2}>
      <Skeleton variant="rounded" width={180} height={36} />
      <Paper
        variant="outlined"
        sx={{ borderColor: palette.border, bgcolor: palette.paper, borderRadius: 2, overflow: 'hidden' }}
      >
        <Box sx={{ p: 2.5, bgcolor: palette.backgroundAlt, borderBottom: `1px solid ${palette.border}` }}>
          <Stack direction={{ xs: 'column', sm: 'row' }} spacing={2}>
            <Skeleton variant="rounded" width={96} height={96} />
            <Box sx={{ flex: 1 }}>
              <Skeleton variant="text" width="55%" height={32} />
              <Skeleton variant="text" width="35%" height={24} sx={{ mt: 1 }} />
              <Skeleton variant="text" width="45%" height={20} sx={{ mt: 1 }} />
            </Box>
          </Stack>
        </Box>
        <Box sx={{ p: 2.5 }}>
          <Stack direction={{ xs: 'column', md: 'row' }} spacing={2}>
            {[1, 2, 3].map((item) => (
              <Paper
                key={item}
                variant="outlined"
                sx={{
                  flex: 1,
                  p: 2,
                  borderColor: palette.border,
                  bgcolor: palette.backgroundAlt,
                }}
              >
                <Skeleton variant="text" width="40%" height={18} />
                <Skeleton variant="text" width="70%" height={24} sx={{ mt: 2 }} />
                <Skeleton variant="text" width="60%" height={24} sx={{ mt: 1.5 }} />
                <Skeleton variant="text" width="50%" height={24} sx={{ mt: 1.5 }} />
              </Paper>
            ))}
          </Stack>
        </Box>
      </Paper>
    </Stack>
  );
}

export default AppointmentDetailSkeleton;
