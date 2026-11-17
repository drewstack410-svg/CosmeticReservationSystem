import { Box, CircularProgress, Typography } from '@mui/material';
import { keyframes } from '@emotion/react';
import PropTypes from 'prop-types';

const fadeIn = keyframes`
  from { opacity: 0; }
  to { opacity: 1; }
`;

const fadeOut = keyframes`
  from { opacity: 1; }
  to { opacity: 0; }
`;

function LoadingScreen({ isExiting }) {
  return (
    <Box
      sx={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        bottom: 0,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        bgcolor: 'background.default',
        zIndex: 9999,
        animation: isExiting
          ? `${fadeOut} 0.25s ease-out forwards`
          : `${fadeIn} 0.25s ease-out`,
      }}
    >
      <CircularProgress
        size={56}
        thickness={4}
        sx={{
          color: 'primary.main',
          mb: 2,
        }}
      />
      <Typography variant="body2" color="text.secondary">
        Loading...
      </Typography>
    </Box>
  );
}

LoadingScreen.propTypes = {
  isExiting: PropTypes.bool,
};

LoadingScreen.defaultProps = {
  isExiting: false,
};

export default LoadingScreen;
