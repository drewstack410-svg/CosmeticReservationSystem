import PropTypes from 'prop-types';
import AddIcon from '@mui/icons-material/Add';
import TrendingUpIcon from '@mui/icons-material/TrendingUp';
import Button from '@mui/material/Button';
import { DREWSTACK_CLIENT_URL } from '../../config/drewstackClient';

const animatedGradientSx = {
  background:
    'linear-gradient(90deg, #00D2FF 0%, #9D50BB 20%, #8A2BE2 40%, #00D2FF 50%, #9D50BB 70%, #8A2BE2 80%, #00D2FF 100%)',
  backgroundSize: '200% 100%',
  color: '#fff',
  fontWeight: 700,
  borderRadius: 999,
  px: 2.5,
  py: 1,
  boxShadow: 'none',
  textTransform: 'none',
  willChange: 'background-position',
  '@keyframes newSystemGradientShift': {
    '0%': { backgroundPosition: '100% center' },
    '100%': { backgroundPosition: '0% center' },
  },
  animation: 'newSystemGradientShift 18s linear infinite',
  '&:hover': {
    color: '#fff',
    boxShadow: '0 6px 24px rgba(157, 80, 187, 0.45)',
    backgroundSize: '200% 100%',
  },
  '@media (prefers-reduced-motion: reduce)': {
    animation: 'none',
    background: 'linear-gradient(90deg, #00D2FF 0%, #9D50BB 55%, #8A2BE2 100%)',
  },
};

function NewSystemButton({ isActive = false, isExpired = false, fullWidth = false, size = 'medium' }) {
  const label = isExpired ? 'Renew Plan' : isActive ? 'Upgrade plan' : 'New system';
  const Icon = isActive || isExpired ? TrendingUpIcon : AddIcon;

  return (
    <Button
      component="a"
      href={DREWSTACK_CLIENT_URL}
      target="_blank"
      rel="noopener noreferrer"
      variant="contained"
      size={size}
      fullWidth={fullWidth}
      startIcon={<Icon />}
      sx={animatedGradientSx}
    >
      {label}
    </Button>
  );
}

NewSystemButton.propTypes = {
  isActive: PropTypes.bool,
  isExpired: PropTypes.bool,
  fullWidth: PropTypes.bool,
  size: PropTypes.oneOf(['small', 'medium', 'large']),
};

export default NewSystemButton;
