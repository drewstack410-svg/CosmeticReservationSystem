import { useState } from 'react';
import {
  Box,
  Typography,
  TextField,
  Button,
  Link,
  Alert,
} from '@mui/material';
import { useNavigate, useLocation } from 'react-router-dom';
import { Formik } from 'formik';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { auth } from '../config/firebase';
import { useAuth } from '../contexts/AuthContext';
import { useLicense } from '../contexts/LicenseContext';
import { useCompany } from '../contexts/CompanyProvider';
import { useCapstone } from '../config/capstone';
import { fetchUser } from '../api/users';
import { isCustomerRole } from '../api/roles';
import { loginValidationSchema } from '../utils/validation';
import ForgotPasswordDialog from '../components/dialogs/ForgotPasswordDialog';
import PasswordField from '../components/fields/PasswordField';
import { useLandingTheme } from '../hooks/useLandingTheme';

const FIREBASE_ERROR_MESSAGES = {
  'auth/invalid-credential': 'Invalid email or password.',
  'auth/user-not-found': 'No account found with this email.',
  'auth/wrong-password': 'Incorrect password.',
  'auth/too-many-requests': 'Too many failed attempts. Please try again later.',
  'auth/user-disabled': 'This account has been disabled.',
  'auth/network-request-failed': 'Network error. Please check your connection.',
};

function resolvePostLoginPath(profile, locationState) {
  const role = String(profile?.role || '').toLowerCase();
  if (role === 'admin') {
    return '/dashboard';
  }
  return locationState?.from?.pathname || '/dashboard';
}

function Login() {
  const navigate = useNavigate();
  const location = useLocation();
  const { getUserToken, touchSessionActivity } = useAuth();
  const { resolveLicenseAccess } = useLicense();
  const { company } = useCompany();
  const { isCapstone } = useCapstone();
  const {
    authHeading,
    authSubheading,
    authPrimaryButton,
    authForm,
    authLink,
  } = useLandingTheme();
  const [authError, setAuthError] = useState('');
  const [forgotPasswordOpen, setForgotPasswordOpen] = useState(false);

  const sessionNotice = (() => {
    if (location.state?.reason === 'session_expired') {
      return 'Your session expired. Please sign in again.';
    }
    if (location.state?.reason === 'idle_timeout') {
      return 'You were signed out due to inactivity.';
    }
    return '';
  })();

  const initialValues = {
    email: '',
    password: '',
  };

  const handleSubmit = async (values, { setSubmitting }) => {
    setAuthError('');

    try {
      const userCredential = await signInWithEmailAndPassword(auth, values.email, values.password);
      const idToken = await getUserToken(userCredential.user);
      touchSessionActivity?.();

      let access = { licensed: true, expired: false };
      if (!isCapstone) {
        access = await resolveLicenseAccess({ authToken: idToken, live: false });
      }

      let profile = null;
      try {
        profile = await fetchUser(userCredential.user.uid);
      } catch {
        profile = null;
      }

      const endUser = isCustomerRole(profile?.role);
      if (!isCapstone && !access.licensed) {
        if (endUser) {
          navigate('/maintenance', { replace: true });
          return;
        }
        if (access.expired) {
          navigate('/license-expired', { replace: true });
          return;
        }
        navigate('/license', {
          replace: true,
          state: { from: location.state?.from },
        });
        return;
      }

      const destination = resolvePostLoginPath(profile, location.state);
      navigate(destination, { replace: true });
    } catch (err) {
      const message = FIREBASE_ERROR_MESSAGES[err.code]
        || (typeof err?.code === 'string' && err.code.startsWith('auth/')
          ? 'Failed to sign in. Please check your credentials.'
          : 'Sign-in could not be completed. Please try again.');
      setAuthError(message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <Box sx={{ mb: { xs: 2.5, sm: 3 } }}>
        <Typography component="h1" gutterBottom sx={authHeading}>
          Welcome back
        </Typography>
        <Typography sx={authSubheading}>
          Sign in to your {company.companyName} account to manage appointments and your profile.
        </Typography>
      </Box>

      {sessionNotice && (
        <Alert severity="info" sx={{ mb: 2, borderRadius: 0 }}>
          {sessionNotice}
        </Alert>
      )}

      {authError && (
        <Alert severity="error" sx={{ mb: 3, borderRadius: 0 }}>
          {authError}
        </Alert>
      )}

      <Formik
        initialValues={initialValues}
        validationSchema={loginValidationSchema}
        onSubmit={handleSubmit}
      >
        {({ values, errors, touched, handleChange, handleBlur, handleSubmit, isSubmitting }) => (
          <Box component="form" onSubmit={handleSubmit} sx={authForm}>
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
            />
            <PasswordField
              fullWidth
              label="Password"
              name="password"
              value={values.password}
              onChange={handleChange}
              onBlur={handleBlur}
              error={touched.password && Boolean(errors.password)}
              helperText={touched.password && errors.password}
              margin="normal"
              autoComplete="current-password"
            />

            <Box sx={{ textAlign: 'right', mt: 0.5 }}>
              <Link
                component="button"
                type="button"
                variant="body2"
                onClick={() => setForgotPasswordOpen(true)}
                sx={{ ...authLink, cursor: 'pointer' }}
              >
                Forgot password?
              </Link>
            </Box>

            <Button
              type="submit"
              fullWidth
              variant="contained"
              disableElevation
              size="large"
              disabled={isSubmitting}
              sx={{ ...authPrimaryButton, mt: 3 }}
            >
              {isSubmitting ? 'Signing in...' : 'Sign In'}
            </Button>
          </Box>
        )}
      </Formik>

      <ForgotPasswordDialog
        open={forgotPasswordOpen}
        onClose={() => setForgotPasswordOpen(false)}
      />
    </>
  );
}

export default Login;
