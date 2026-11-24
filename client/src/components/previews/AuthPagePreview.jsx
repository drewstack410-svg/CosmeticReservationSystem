import PropTypes from 'prop-types';
import {
  Box,
  Button,
  TextField,
  Typography,
} from '@mui/material';
import ArrowBackIcon from '@mui/icons-material/ArrowBack';
import AuthBrandPanel from '../panels/AuthBrandPanel';
import { palette } from '../../theme/colors';
import { AUTH_BRAND_PANEL_WIDTH } from '../../theme/authLayout';

function LoginFormPreview() {
  return (
    <Box sx={{ width: '100%', maxWidth: 280, pointerEvents: 'none' }}>
      <Typography variant="h6" fontWeight={600} gutterBottom sx={{ fontSize: '1.1rem' }}>
        Sign in
      </Typography>
      <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mb: 1.5 }}>
        Enter your credentials to access your shop dashboard
      </Typography>

      <TextField
        fullWidth
        size="small"
        label="Email"
        margin="dense"
        value=""
        InputProps={{ readOnly: true }}
      />
      <TextField
        fullWidth
        size="small"
        label="Password"
        type="password"
        margin="dense"
        value=""
        InputProps={{ readOnly: true }}
      />

      <Typography
        variant="caption"
        color="primary"
        sx={{ display: 'block', textAlign: 'right', mt: 0.5, fontWeight: 500 }}
      >
        Forgot password?
      </Typography>

      <Button
        fullWidth
        variant="contained"
        color="primary"
        size="small"
        sx={{
          mt: 2,
          py: 0.85,
          fontWeight: 600,
          fontSize: '0.8rem',
        }}
      >
        Sign In
      </Button>
    </Box>
  );
}

function AuthPagePreview({ authAds }) {
  return (
    <Box
      aria-label="Login page preview"
      sx={{
        borderRadius: 1.5,
        overflow: 'hidden',
        border: `1px solid ${palette.border}`,
        bgcolor: palette.paper,
        position: 'relative',
        width: '100%',
        height: '100%',
        display: 'flex',
        flexDirection: 'column',
      }}
    >
      <Box
        sx={{
          position: 'absolute',
          top: 8,
          left: 8,
          zIndex: 2,
          pointerEvents: 'none',
        }}
      >
        <Button
          size="small"
          startIcon={<ArrowBackIcon sx={{ fontSize: '14px !important' }} />}
          sx={{
            color: '#fff',
            fontSize: '0.7rem',
            minWidth: 0,
            px: 1,
            py: 0.25,
            textTransform: 'none',
          }}
        >
          Back
        </Button>
      </Box>

      <Box sx={{ display: 'flex', alignItems: 'stretch', flex: 1, minHeight: 0 }}>
        <Box
          sx={{
            width: AUTH_BRAND_PANEL_WIDTH,
            minWidth: 100,
            flexShrink: 0,
            alignSelf: 'stretch',
            display: 'flex',
          }}
        >
          <AuthBrandPanel ads={authAds} />
        </Box>
        <Box
          sx={{
            flex: 1,
            minWidth: 0,
            alignSelf: 'stretch',
            bgcolor: 'background.default',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            px: 2,
            py: 2.5,
          }}
        >
          <LoginFormPreview />
        </Box>
      </Box>
    </Box>
  );
}

AuthPagePreview.propTypes = {
  authAds: PropTypes.object,
};

export default AuthPagePreview;
