import { Box, Grid, Paper, Skeleton } from '@mui/material';
import PropTypes from 'prop-types';
import { palette } from '../../theme/colors';

function HeroSkeleton() {
  return (
    <Paper
      sx={{
        borderRadius: 3,
        p: { xs: 3, md: 4 },
        mb: 3,
        background: palette.ink,
        border: `1px solid ${palette.border}`,
      }}
    >
      <Skeleton variant="text" width={120} height={20} sx={{ mb: 1, bgcolor: palette.overlay }} />
      <Skeleton variant="text" width={280} height={48} sx={{ mb: 1, bgcolor: palette.overlay }} />
      <Skeleton variant="text" width="55%" height={28} sx={{ bgcolor: palette.overlay }} />
    </Paper>
  );
}

function HomeDashboardSkeleton() {
  return (
    <>
      <Grid container spacing={3}>
        {[true, false, false].map((featured, index) => (
          <Grid key={index} size={{ xs: 12, sm: 4 }}>
            <Paper
              sx={{
                p: 3,
                textAlign: 'center',
                ...(featured
                  ? { background: palette.inkSoft, border: `1px solid ${palette.border}` }
                  : { border: `1px solid ${palette.border}` }),
              }}
            >
              <Skeleton
                variant="circular"
                width={40}
                height={40}
                sx={{
                  mx: 'auto',
                  mb: 1.5,
                  bgcolor: featured ? palette.overlay : undefined,
                }}
              />
              <Skeleton
                variant="text"
                width="35%"
                height={36}
                sx={{ mx: 'auto', mb: 0.5, bgcolor: featured ? palette.overlay : undefined }}
              />
              <Skeleton
                variant="text"
                width="65%"
                sx={{ mx: 'auto', bgcolor: featured ? palette.overlay : undefined }}
              />
            </Paper>
          </Grid>
        ))}
      </Grid>

      <Paper
        sx={{
          p: 3,
          mt: 3,
          border: `1px solid ${palette.border}`,
          borderLeft: `4px solid ${palette.ink}`,
        }}
      >
        <Skeleton variant="text" width={160} height={32} sx={{ mb: 2 }} />
        {[85, 92, 78].map((width) => (
          <Box key={width} sx={{ display: 'flex', alignItems: 'flex-start', gap: 1.5, mb: 1.5 }}>
            <Skeleton variant="circular" width={20} height={20} sx={{ mt: 0.25, flexShrink: 0 }} />
            <Skeleton variant="text" width={`${width}%`} />
          </Box>
        ))}
      </Paper>
    </>
  );
}

function AboutDashboardSkeleton() {
  return (
    <Paper sx={{ p: 3, mt: 3, border: `1px solid ${palette.border}` }}>
      <Skeleton variant="text" width={220} height={36} sx={{ mb: 2 }} />
      <Skeleton variant="text" width="100%" />
      <Skeleton variant="text" width="100%" />
      <Skeleton variant="text" width="92%" sx={{ mb: 2 }} />
      <Skeleton variant="text" width="100%" />
      <Skeleton variant="text" width="88%" />
    </Paper>
  );
}

function DashboardSkeleton({ variant = 'home' }) {
  return (
    <Box aria-busy="true" aria-label="Loading dashboard">
      <HeroSkeleton />
      {variant === 'about' ? <AboutDashboardSkeleton /> : <HomeDashboardSkeleton />}
    </Box>
  );
}

DashboardSkeleton.propTypes = {
  variant: PropTypes.oneOf(['home', 'about']),
};

export default DashboardSkeleton;
