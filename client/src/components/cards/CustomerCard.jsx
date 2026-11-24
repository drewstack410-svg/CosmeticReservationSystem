import PropTypes from 'prop-types';
import {
  Avatar,
  Box,
  Card,
  CardActionArea,
  Chip,
  Stack,
  Typography,
} from '@mui/material';
import { Email, Person } from '@mui/icons-material';
import { formatUserName } from '../../api/users';
import { palette } from '../../theme/colors';

function CustomerCard({ customer, onClick }) {
  const name = formatUserName(customer);

  return (
    <Card
      variant="outlined"
      sx={{
        height: '100%',
        borderColor: palette.border,
        bgcolor: palette.paper,
        borderRadius: 2,
        transition: 'box-shadow 0.2s ease, border-color 0.2s ease',
        '&:hover': {
          borderColor: palette.borderHover,
          boxShadow: '0 8px 24px rgba(15, 23, 42, 0.08)',
        },
      }}
    >
      <CardActionArea onClick={onClick} sx={{ height: '100%', p: 2 }}>
        <Stack spacing={1.5} alignItems="center" textAlign="center">
          <Avatar
            src={customer.photoURL || undefined}
            sx={{
              width: 56,
              height: 56,
              bgcolor: palette.navHover,
              color: 'primary.main',
              fontSize: '1.1rem',
              fontWeight: 700,
            }}
          >
            {name.charAt(0).toUpperCase() || '?'}
          </Avatar>

          <Box sx={{ minWidth: 0, width: '100%' }}>
            <Typography variant="subtitle1" fontWeight={700} noWrap>
              {name}
            </Typography>
            <Stack
              direction="row"
              spacing={0.5}
              alignItems="center"
              justifyContent="center"
              sx={{ mt: 0.5, color: 'text.secondary' }}
            >
              <Email sx={{ fontSize: 14 }} />
              <Typography variant="caption" noWrap>
                {customer.email || '—'}
              </Typography>
            </Stack>
          </Box>

          <Stack direction="row" spacing={0.75} flexWrap="wrap" justifyContent="center" useFlexGap>
            <Chip
              icon={<Person sx={{ fontSize: '14px !important' }} />}
              label="Client"
              size="small"
              variant="outlined"
              sx={{ borderColor: palette.border }}
            />
            {customer.isVip ? (
              <Chip label="VIP" size="small" color="warning" />
            ) : null}
          </Stack>
        </Stack>
      </CardActionArea>
    </Card>
  );
}

CustomerCard.propTypes = {
  customer: PropTypes.object.isRequired,
  onClick: PropTypes.func.isRequired,
};

export default CustomerCard;
