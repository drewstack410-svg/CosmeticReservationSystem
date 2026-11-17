import { Box, Divider, Paper, Skeleton, Stack } from '@mui/material';
import { palette } from '../../theme/colors';

const ROLE_SKELETON_COUNT = 3;

function RoleListItemSkeleton() {
  return (
    <Stack direction="row" alignItems="center" spacing={1.5} sx={{ px: 1, py: 1.25 }}>
      <Skeleton variant="circular" width={36} height={36} />
      <Skeleton variant="text" width="55%" height={24} sx={{ flex: 1 }} />
      <Skeleton variant="rounded" width={52} height={22} />
    </Stack>
  );
}

function PermissionRowSkeleton({ showDivider = true }) {
  return (
    <Box>
      <Stack direction="row" alignItems="center" spacing={2} sx={{ px: 3, py: 2 }}>
        <Skeleton variant="rounded" width={40} height={40} sx={{ borderRadius: 2, flexShrink: 0 }} />
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Skeleton variant="text" width="40%" height={28} />
          <Skeleton variant="text" width="72%" height={20} />
        </Box>
        <Skeleton variant="rounded" width={42} height={24} sx={{ borderRadius: 12 }} />
      </Stack>
      {showDivider && <Divider />}
    </Box>
  );
}

function AccessSkeleton() {
  return (
    <Box
      aria-busy="true"
      aria-label="Loading access settings"
      sx={{
        display: 'flex',
        flexDirection: { xs: 'column', md: 'row' },
        alignItems: 'flex-start',
        gap: 2,
      }}
    >
      <Paper
        variant="outlined"
        elevation={0}
        sx={{
          width: { xs: '100%', md: 300 },
          flexShrink: 0,
          alignSelf: { md: 'flex-start' },
          position: { md: 'sticky' },
          top: { md: 24 },
          borderColor: palette.border,
          bgcolor: palette.paper,
          borderRadius: 2,
          boxShadow: '0 8px 24px rgba(15, 23, 42, 0.08)',
          overflow: 'hidden',
        }}
      >
        <Stack
          direction="row"
          alignItems="center"
          justifyContent="space-between"
          sx={{ px: 2, py: 1.75, borderBottom: `1px solid ${palette.border}` }}
        >
          <Skeleton variant="text" width={56} height={28} />
          <Stack direction="row" spacing={0.5}>
            <Skeleton variant="circular" width={32} height={32} />
          </Stack>
        </Stack>
        <Box sx={{ py: 1 }}>
          {Array.from({ length: ROLE_SKELETON_COUNT }, (_, index) => (
            <RoleListItemSkeleton key={index} />
          ))}
        </Box>
      </Paper>

      <Paper
        variant="outlined"
        elevation={0}
        sx={{
          flex: 1,
          minWidth: 0,
          borderColor: palette.border,
          bgcolor: palette.paper,
          borderRadius: 2,
          overflow: 'hidden',
        }}
      >
        <Box sx={{ px: 3, pt: 3, pb: 2 }}>
          <Skeleton variant="text" width={160} height={40} sx={{ mb: 1 }} />
          <Skeleton variant="text" width="55%" height={22} />
        </Box>
        <Divider />
        {Array.from({ length: 5 }, (_, index) => (
          <PermissionRowSkeleton key={index} showDivider={index < 4} />
        ))}
      </Paper>
    </Box>
  );
}

export default AccessSkeleton;
