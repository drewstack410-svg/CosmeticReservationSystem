import PropTypes from 'prop-types';
import { Box, Link, TextField, Typography } from '@mui/material';

function SignupVerifyEmailStep({
  email,
  otp,
  otpError,
  otpTouched,
  info,
  sending,
  onOtpChange,
  onOtpBlur,
  onResend,
  headingSx,
  subheadingSx,
  linkSx,
}) {
  return (
    <Box>
      <Typography sx={{ ...headingSx, mb: 0.5 }}>
        Verify your email
      </Typography>
      <Typography sx={{ ...subheadingSx, mb: 2 }}>
        Enter the 6-digit code we sent to {email || 'your email'}.
      </Typography>

      <TextField
        fullWidth
        label="Verification code"
        name="otp"
        value={otp}
        onChange={onOtpChange}
        onBlur={onOtpBlur}
        error={otpTouched && Boolean(otpError)}
        helperText={(otpTouched && otpError) || info || 'Check your inbox and spam folder.'}
        margin="normal"
        inputProps={{ inputMode: 'numeric', pattern: '[0-9]*', maxLength: 6 }}
        autoComplete="one-time-code"
        autoFocus
      />

      <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
        Didn&apos;t get a code?{' '}
        <Link
          component="button"
          type="button"
          onClick={onResend}
          disabled={sending}
          sx={{ ...linkSx, fontWeight: 600 }}
        >
          {sending ? 'Sending…' : 'Resend code'}
        </Link>
      </Typography>
    </Box>
  );
}

SignupVerifyEmailStep.propTypes = {
  email: PropTypes.string,
  otp: PropTypes.string,
  otpError: PropTypes.string,
  otpTouched: PropTypes.bool,
  info: PropTypes.string,
  sending: PropTypes.bool,
  onOtpChange: PropTypes.func.isRequired,
  onOtpBlur: PropTypes.func.isRequired,
  onResend: PropTypes.func.isRequired,
  headingSx: PropTypes.object,
  subheadingSx: PropTypes.object,
  linkSx: PropTypes.object,
};

export default SignupVerifyEmailStep;
