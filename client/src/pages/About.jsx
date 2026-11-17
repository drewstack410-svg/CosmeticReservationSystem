import { Typography, Box, Paper } from '@mui/material';
import { brand } from '../theme/brand';
import { palette } from '../theme/colors';

function About() {
  return (
    <Box>
      <Box
        sx={{
          borderRadius: 3,
          p: { xs: 3, md: 4 },
          mb: 3,
          background: palette.ink,
          color: palette.onInk,
        }}
      >
        <Typography variant="h4" component="h1" fontWeight={700}>
          About {brand.name}
        </Typography>
        <Typography variant="body1" sx={{ color: palette.onInkMuted, mt: 1 }}>
          Built for laundry shops that need clarity from drop-off to delivery.
        </Typography>
      </Box>

      <Paper
        sx={{
          p: 3,
          border: `1px solid ${palette.border}`,
          borderLeft: `4px solid ${palette.ink}`,
        }}
      >
        <Typography variant="h5" gutterBottom fontWeight={600}>
          Laundry operations, simplified
        </Typography>
        <Typography variant="body1" color="text.secondary" paragraph>
          {brand.name} helps laundromats, wash-and-fold services, and dry cleaners
          manage daily work — from the moment a bag arrives to the moment it goes
          back to the customer.
        </Typography>
        <Typography variant="body1" color="text.secondary" paragraph>
          We built this platform for shop owners who need clear order status,
          reliable customer records, and less time spent hunting for missing loads.
        </Typography>
        <Typography variant="body1" color="text.secondary">
          {brand.tagline}
        </Typography>
      </Paper>
    </Box>
  );
}

export default About;
