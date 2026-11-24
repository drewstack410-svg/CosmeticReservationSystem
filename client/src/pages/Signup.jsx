import { useEffect, useState } from 'react';
import { Box, CircularProgress, Typography, Alert } from '@mui/material';
import { useNavigate } from 'react-router-dom';
import SignupStepper from '../components/steps/SignupStepper';
import { useCompany } from '../contexts/CompanyProvider';
import { useCapstone } from '../config/capstone';
import { useLandingTheme } from '../hooks/useLandingTheme';

function Signup() {
  const navigate = useNavigate();
  const { company } = useCompany();
  const { isCapstone } = useCapstone();
  const { authHeading, authSubheading } = useLandingTheme();
  const [authError, setAuthError] = useState('');

  useEffect(() => {
    if (isCapstone) {
      navigate('/login', { replace: true });
    }
  }, [isCapstone, navigate]);

  if (isCapstone) {
    return (
      <Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
        <CircularProgress size={28} />
      </Box>
    );
  }

  return (
    <>
      <Box sx={{ mb: { xs: 2.5, sm: 3 } }}>
        <Typography component="h1" gutterBottom sx={authHeading}>
          Join {company.companyName}
        </Typography>
        <Typography sx={authSubheading}>
          Create your account to book consultations and manage your aesthetic care journey.
        </Typography>
      </Box>

      {authError && (
        <Alert severity="error" sx={{ mb: 3, borderRadius: 0 }}>
          {authError}
        </Alert>
      )}

      <SignupStepper onError={setAuthError} />
    </>
  );
}

export default Signup;
