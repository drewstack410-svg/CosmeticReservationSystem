import { Box, Divider, Grid, Paper, Skeleton, Stack } from '@mui/material';
import { palette } from '../../theme/colors';

function PermissionRowSkeleton() {
  return (
    <Stack direction="row" spacing={2} alignItems="center" sx={{ px: 2.5, py: 2 }}>
      <Skeleton variant="rounded" width={40} height={40} sx={{ borderRadius: 2, flexShrink: 0 }} />
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Skeleton variant="text" width="36%" height={22} />
        <Skeleton variant="text" width="72%" height={20} />
      </Box>
      <Skeleton variant="rounded" width={92} height={24} sx={{ flexShrink: 0 }} />
    </Stack>
  );
}

function DetailFieldSkeleton() {
  return (
    <Stack direction="row" spacing={1.25} alignItems="flex-start">
      <Skeleton variant="circular" width={18} height={18} sx={{ mt: 0.2, flexShrink: 0 }} />
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Skeleton variant="text" width={72} height={16} />
        <Skeleton variant="text" width="88%" height={20} />
      </Box>
    </Stack>
  );
}

function StaffProfileSkeleton() {
  return (
    <Box aria-busy="true" aria-label="Loading member profile">
      <Stack spacing={2}>
        <Skeleton variant="rounded" width={148} height={36} />

        <Paper
          variant="outlined"
          elevation={0}
          sx={{
            borderColor: palette.border,
            bgcolor: palette.paper,
            borderRadius: 2,
            overflow: 'hidden',
          }}
        >
          <Box
            sx={{
              p: { xs: 2, sm: 2.5 },
              borderBottom: `1px solid ${palette.border}`,
              bgcolor: palette.backgroundAlt,
            }}
          >
            <Stack
              direction={{ xs: 'column', sm: 'row' }}
              spacing={2}
              alignItems={{ sm: 'center' }}
              justifyContent="space-between"
            >
              <Stack direction="row" spacing={2} alignItems="center" sx={{ minWidth: 0, width: '100%' }}>
                <Skeleton variant="circular" width={64} height={64} />
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 0.75 }}>
                    <Skeleton variant="text" width={160} height={32} />
                    <Skeleton variant="rounded" width={64} height={24} />
                  </Stack>
                  <Skeleton variant="text" width={{ xs: '80%', sm: 220 }} height={22} />
                </Box>
              </Stack>
              <Stack direction="row" spacing={1} sx={{ flexShrink: 0 }}>
                <Skeleton variant="rounded" width={72} height={32} />
                <Skeleton variant="rounded" width={84} height={32} />
              </Stack>
            </Stack>
          </Box>

          <Box sx={{ p: { xs: 2, sm: 2.5 } }}>
            <Grid container spacing={3} alignItems="flex-start">
              <Grid size={{ xs: 12, md: 8 }}>
                <Skeleton variant="text" width={72} height={18} sx={{ mb: 1.5 }} />

                <Paper
                  variant="outlined"
                  sx={{ borderColor: palette.border, bgcolor: palette.backgroundAlt, overflow: 'hidden' }}
                >
                  <Box sx={{ px: 2.5, py: 2, borderBottom: `1px solid ${palette.border}` }}>
                    <Stack direction="row" spacing={1} alignItems="center" sx={{ mb: 1 }}>
                      <Skeleton variant="text" width={96} height={28} />
                      <Skeleton variant="rounded" width={88} height={24} />
                    </Stack>
                    <Skeleton variant="text" width="92%" height={20} />
                    <Skeleton variant="text" width="68%" height={20} />
                  </Box>

                  <Stack divider={<Divider />}>
                    <PermissionRowSkeleton />
                    <PermissionRowSkeleton />
                    <PermissionRowSkeleton />
                  </Stack>
                </Paper>
              </Grid>

              <Grid size={{ xs: 12, md: 4 }}>
                <Paper
                  variant="outlined"
                  sx={{
                    p: 2.5,
                    borderColor: palette.border,
                    bgcolor: palette.paper,
                    height: '100%',
                  }}
                >
                  <Skeleton variant="text" width={112} height={18} sx={{ mb: 1.5 }} />
                  <Stack spacing={1.75}>
                    <DetailFieldSkeleton />
                    <DetailFieldSkeleton />
                    <DetailFieldSkeleton />
                  </Stack>

                  <Divider sx={{ my: 2.5 }} />

                  <Skeleton variant="text" width={72} height={18} sx={{ mb: 1.5 }} />
                  <Stack spacing={1.75}>
                    <DetailFieldSkeleton />
                    <DetailFieldSkeleton />
                    <DetailFieldSkeleton />
                    <DetailFieldSkeleton />
                  </Stack>
                </Paper>
              </Grid>
            </Grid>
          </Box>
        </Paper>
      </Stack>
    </Box>
  );
}

export default StaffProfileSkeleton;
