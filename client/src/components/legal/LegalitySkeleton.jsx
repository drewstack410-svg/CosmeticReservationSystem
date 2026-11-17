import { Box, Paper, Skeleton, Stack } from '@mui/material';
import { palette } from '../../theme/colors';

const TAB_SKELETON_WIDTHS = [112, 128, 108, 140];
const SECTION_SKELETON_COUNT = 2;

function LegalitySectionSkeleton() {
  return (
    <Paper
      variant="outlined"
      sx={{
        p: 2,
        borderColor: palette.border,
        bgcolor: palette.backgroundAlt,
      }}
    >
      <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 1.5 }}>
        <Skeleton variant="text" width={140} height={24} />
        <Skeleton variant="circular" width={32} height={32} />
      </Stack>
      <Skeleton variant="rounded" height={40} sx={{ mb: 1.5, borderRadius: 1 }} />
      <Skeleton variant="rounded" height={132} sx={{ borderRadius: 1 }} />
    </Paper>
  );
}

function LegalitySkeleton() {
  return (
    <Box aria-busy="true" aria-label="Loading legality settings" sx={{ width: '100%' }}>
      <Paper
        variant="outlined"
        sx={{
          p: 2,
          borderColor: palette.border,
          bgcolor: palette.paper,
        }}
      >
        <Stack
          direction="row"
          spacing={2}
          sx={{
            mb: 2,
            pb: 1,
            borderBottom: `1px solid ${palette.border}`,
            overflowX: 'auto',
          }}
        >
          {TAB_SKELETON_WIDTHS.map((width) => (
            <Skeleton key={width} variant="rounded" width={width} height={32} sx={{ flexShrink: 0 }} />
          ))}
        </Stack>

        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          spacing={1.5}
          alignItems={{ sm: 'center' }}
          justifyContent="space-between"
          sx={{ mb: 2 }}
        >
          <Box sx={{ width: '100%' }}>
            <Skeleton variant="text" width={160} height={28} />
            <Skeleton variant="text" width={120} height={18} />
          </Box>
          <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
            <Skeleton variant="rounded" width={96} height={32} />
            <Skeleton variant="rounded" width={136} height={32} />
            <Skeleton variant="rounded" width={72} height={32} />
          </Stack>
        </Stack>

        <Skeleton variant="text" width={{ xs: '100%', sm: '72%' }} height={20} sx={{ mb: 2 }} />
        <Skeleton variant="text" width={{ xs: '88%', sm: '48%' }} height={20} sx={{ mb: 2 }} />

        <Stack spacing={2}>
          {Array.from({ length: SECTION_SKELETON_COUNT }, (_, index) => (
            <LegalitySectionSkeleton key={index} />
          ))}
        </Stack>
      </Paper>
    </Box>
  );
}

export default LegalitySkeleton;
