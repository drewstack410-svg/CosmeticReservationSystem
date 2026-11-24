import { useState } from 'react';
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Typography,
  TextField,
  Button,
  Alert,
  IconButton,
  Link,
  Box,
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import { Formik } from 'formik';
import {
  forgotPasswordResetSchema,
  forgotPasswordSendOtpSchema,
} from '../../utils/validation';
import { resetPasswordWithOtp, sendForgotPasswordOtp } from '../../api/auth';
import PasswordField from '../fields/PasswordField';
import PropTypes from 'prop-types';

function ForgotPasswordDialog({ open, onClose }) {
  const [step, setStep] = useState('email');
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [resetComplete, setResetComplete] = useState(false);

  const handleClose = () => {
    setStep('email');
    setEmail('');
    setError('');
    setInfo('');
    setResetComplete(false);
    onClose();
  };

  const handleSendOtp = async (values, { setSubmitting }) => {
    setError('');
    setInfo('');

    try {
      const result = await sendForgotPasswordOtp(values.email);
      setEmail(values.email.trim());
      setStep('reset');
      setInfo(result.message || 'Verification code sent. Check your email.');
    } catch (err) {
      setError(err.message || 'Failed to send verification code. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetPassword = async (values, { setSubmitting }) => {
    setError('');
    setInfo('');

    try {
      const result = await resetPasswordWithOtp({
        email: values.email,
        otp: values.otp,
        password: values.password,
      });
      setResetComplete(true);
      setInfo(result.message || 'Password updated successfully.');
    } catch (err) {
      setError(err.message || 'Failed to reset password. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResendOtp = async () => {
    if (!email) return;

    setError('');
    setInfo('');

    try {
      const result = await sendForgotPasswordOtp(email);
      setInfo(result.message || 'A new verification code was sent.');
    } catch (err) {
      setError(err.message || 'Failed to resend verification code.');
    }
  };

  return (
    <Dialog
      open={open}
      onClose={handleClose}
      maxWidth="sm"
      fullWidth
      PaperProps={{
        sx: { borderRadius: 2 },
      }}
    >
      <DialogTitle sx={{ m: 0, p: 2, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <Typography variant="h6" fontWeight={600}>
          Forgot Password
        </Typography>
        <IconButton
          aria-label="close"
          onClick={handleClose}
          sx={{
            color: (theme) => theme.palette.grey[500],
          }}
        >
          <CloseIcon />
        </IconButton>
      </DialogTitle>
      <DialogContent dividers>
        <Typography variant="body2" color="text.secondary" sx={{ mb: 3 }}>
          {step === 'email'
            ? "Enter your email and we'll send you a one-time verification code."
            : 'Enter the code from your email and choose a new password.'}
        </Typography>

        {info && (
          <Alert severity="success" sx={{ mb: 3 }}>
            {info}
          </Alert>
        )}

        {error && (
          <Alert severity="error" sx={{ mb: 3 }}>
            {error}
          </Alert>
        )}

        {step === 'email' ? (
          <Formik
            initialValues={{ email: '' }}
            validationSchema={forgotPasswordSendOtpSchema}
            onSubmit={handleSendOtp}
          >
            {({ values, errors, touched, handleChange, handleBlur, handleSubmit, isSubmitting }) => (
              <form onSubmit={handleSubmit} id="forgot-password-email-form">
                <TextField
                  fullWidth
                  label="Email"
                  name="email"
                  type="email"
                  value={values.email}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  error={touched.email && Boolean(errors.email)}
                  helperText={touched.email && errors.email}
                  margin="normal"
                  autoComplete="email"
                  autoFocus
                />
                <DialogActions sx={{ px: 0, py: 2, justifyContent: 'flex-end', gap: 1 }}>
                  <Button onClick={handleClose} color="inherit" type="button">
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    variant="contained"
                    disabled={isSubmitting}
                  >
                    {isSubmitting ? 'Sending...' : 'Send Code'}
                  </Button>
                </DialogActions>
              </form>
            )}
          </Formik>
        ) : (
          <Formik
            initialValues={{
              email,
              otp: '',
              password: '',
              confirmPassword: '',
            }}
            enableReinitialize
            validationSchema={forgotPasswordResetSchema}
            onSubmit={handleResetPassword}
          >
            {({ values, errors, touched, handleChange, handleBlur, handleSubmit, isSubmitting }) => (
              <form onSubmit={handleSubmit} id="forgot-password-reset-form">
                <TextField
                  fullWidth
                  label="Email"
                  name="email"
                  type="email"
                  value={values.email}
                  margin="normal"
                  autoComplete="email"
                  InputProps={{ readOnly: true }}
                  disabled
                />
                <TextField
                  fullWidth
                  label="Verification code"
                  name="otp"
                  value={values.otp}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  error={touched.otp && Boolean(errors.otp)}
                  helperText={touched.otp && errors.otp}
                  margin="normal"
                  inputProps={{ inputMode: 'numeric', pattern: '[0-9]*', maxLength: 6 }}
                  autoComplete="one-time-code"
                  disabled={resetComplete}
                  autoFocus
                />
                <PasswordField
                  fullWidth
                  label="New password"
                  name="password"
                  value={values.password}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  error={touched.password && Boolean(errors.password)}
                  helperText={touched.password && errors.password}
                  margin="normal"
                  autoComplete="new-password"
                  disabled={resetComplete}
                />
                <PasswordField
                  fullWidth
                  label="Confirm password"
                  name="confirmPassword"
                  value={values.confirmPassword}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  error={touched.confirmPassword && Boolean(errors.confirmPassword)}
                  helperText={touched.confirmPassword && errors.confirmPassword}
                  margin="normal"
                  autoComplete="new-password"
                  disabled={resetComplete}
                />

                {!resetComplete && (
                  <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
                    Didn&apos;t get a code?{' '}
                    <Link
                      component="button"
                      type="button"
                      onClick={handleResendOtp}
                      sx={{ fontWeight: 600 }}
                    >
                      Resend code
                    </Link>
                  </Typography>
                )}

                <DialogActions sx={{ px: 0, py: 2, justifyContent: 'space-between', gap: 1 }}>
                  <Button
                    onClick={() => {
                      setStep('email');
                      setError('');
                      setInfo('');
                    }}
                    color="inherit"
                    type="button"
                    disabled={resetComplete || isSubmitting}
                  >
                    Back
                  </Button>
                  <Box sx={{ display: 'flex', gap: 1 }}>
                    <Button onClick={handleClose} color="inherit" type="button">
                      {resetComplete ? 'Close' : 'Cancel'}
                    </Button>
                    {!resetComplete && (
                      <Button
                        type="submit"
                        variant="contained"
                        disabled={isSubmitting}
                      >
                        {isSubmitting ? 'Updating...' : 'Reset Password'}
                      </Button>
                    )}
                  </Box>
                </DialogActions>
              </form>
            )}
          </Formik>
        )}
      </DialogContent>
    </Dialog>
  );
}

ForgotPasswordDialog.propTypes = {
  open: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
};

export default ForgotPasswordDialog;
