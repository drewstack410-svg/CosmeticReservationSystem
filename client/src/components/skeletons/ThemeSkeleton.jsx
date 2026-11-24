import { Box, Paper, Skeleton, Stack } from '@mui/material';
import { useLandingTheme } from '../../hooks/useLandingTheme';

const paletteColumnWidth = { md: 300, lg: 320 };

function ThemePanelSkeleton({ lines = 3, tall = false }) {
  const { themePagePanel } = useLandingTheme();

  return (
    <Paper variant="outlined" elevation={0} sx={themePagePanel}>
      <Skeleton variant="text" width={120} height={28} sx={{ mb: 1 }} />
      <Skeleton variant="text" width={{ xs: '100%', sm: '72%' }} height={20} sx={{ mb: 2 }} />
      {tall ? (
        <>
          <Stack direction="row" spacing={2} alignItems="flex-start" sx={{ mb: 2 }}>
            <Skeleton variant="rectangular" width={96} height={96} sx={{ flexShrink: 0 }} />
            <Stack spacing={1.25} sx={{ flex: 1 }}>
              <Skeleton variant="rectangular" height={40} />
              <Skeleton variant="rectangular" height={40} />
              <Skeleton variant="rectangular" height={40} />
            </Stack>
          </Stack>
          {Array.from({ length: lines }, (_, index) => (
            <Skeleton
              key={index}
              variant="rectangular"
              height={index === 0 ? 200 : 140}
              sx={{ mb: index < lines - 1 ? 1.5 : 0 }}
            />
          ))}
        </>
      ) : (
        <Stack spacing={1.25}>
          {Array.from({ length: lines }, (_, index) => (
            <Skeleton key={index} variant="rectangular" height={40} />
          ))}
        </Stack>
      )}
    </Paper>
  );
}

function ThemeHeroSkeleton() {
  const { themePagePanel } = useLandingTheme();

  return (
    <Paper variant="outlined" elevation={0} sx={themePagePanel}>
      <Skeleton variant="text" width={80} height={28} sx={{ mb: 1 }} />
      <Skeleton variant="text" width={{ xs: '100%', sm: '80%' }} height={20} sx={{ mb: 2 }} />
      <Stack direction="row" spacing={1.5} sx={{ mb: 2 }}>
        <Skeleton variant="rectangular" height={200} sx={{ flex: 1 }} />
        <Skeleton variant="rectangular" width={113} height={200} />
      </Stack>
      <Stack direction="row" spacing={1.25} sx={{ mb: 1 }}>
        <Skeleton variant="rectangular" width={188} height={96} />
        <Skeleton variant="rectangular" width={188} height={96} />
      </Stack>
      <Skeleton variant="rectangular" height={44} />
    </Paper>
  );
}

function ThemePaletteSkeleton() {
  const { themePagePanel } = useLandingTheme();

  return (
    <Paper variant="outlined" elevation={0} sx={themePagePanel}>
      <Skeleton variant="text" width={80} height={28} sx={{ mb: 1 }} />
      <Skeleton variant="text" width="90%" height={20} sx={{ mb: 2 }} />
      <Stack direction="row" spacing={0.5} sx={{ mb: 2 }}>
        {Array.from({ length: 7 }, (_, index) => (
          <Skeleton key={index} variant="rectangular" height={40} sx={{ flex: 1 }} />
        ))}
      </Stack>
      {Array.from({ length: 5 }, (_, index) => (
        <Skeleton
          key={index}
          variant="rectangular"
          height={44}
          sx={{ mb: index < 4 ? 1 : 0 }}
        />
      ))}
    </Paper>
  );
}

function ThemeSkeleton() {
  const { themePageToolbar } = useLandingTheme();

  return (
    <Box aria-busy="true" aria-label="Loading theme settings" sx={{ width: '100%' }}>
      <Paper variant="outlined" elevation={0} sx={{ ...themePageToolbar, mb: 3 }}>
        <Stack
          direction={{ xs: 'column', sm: 'row' }}
          spacing={1.5}
          alignItems={{ sm: 'center' }}
          justifyContent="space-between"
        >
          <Box sx={{ width: '100%' }}>
            <Skeleton variant="text" width={140} height={24} />
            <Skeleton variant="text" width={180} height={18} />
          </Box>
          <Stack direction="row" spacing={1}>
            <Skeleton variant="rectangular" width={72} height={32} />
            <Skeleton variant="rectangular" width={72} height={32} />
          </Stack>
        </Stack>
      </Paper>

      <Box
        sx={{
          display: { xs: 'block', md: 'flex' },
          alignItems: 'flex-start',
          gap: { md: 2.5, lg: 3 },
        }}
      >
        <Stack spacing={3} sx={{ flex: 1, minWidth: 0 }}>
          <ThemePanelSkeleton lines={3} tall />
          <ThemeHeroSkeleton />
          <Box sx={{ display: { xs: 'block', md: 'none' } }}>
            <Stack spacing={3}>
              <ThemePaletteSkeleton />
              <ThemePanelSkeleton lines={5} />
              <ThemePanelSkeleton lines={2} />
            </Stack>
          </Box>
          <ThemeHeroSkeleton />
        </Stack>

        <Stack
          spacing={3}
          sx={{
            display: { xs: 'none', md: 'flex' },
            width: paletteColumnWidth,
            flexShrink: 0,
          }}
        >
          <ThemePaletteSkeleton />
          <ThemePanelSkeleton lines={5} />
          <ThemePanelSkeleton lines={2} />
        </Stack>
      </Box>
    </Box>
  );
}

export default ThemeSkeleton;
