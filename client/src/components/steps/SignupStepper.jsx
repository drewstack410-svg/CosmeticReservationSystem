import { useEffect, useMemo, useState } from 'react';
import PropTypes from 'prop-types';
import {
  Box,
  Button,
  Checkbox,
  Divider,
  FormControlLabel,
  FormHelperText,
  Link,
  MenuItem,
  Stack,
  Step,
  StepLabel,
  Stepper,
  TextField,
  Typography,
} from '@mui/material';
import { Formik } from 'formik';
import { createUserWithEmailAndPassword, deleteUser } from 'firebase/auth';
import { useNavigate } from 'react-router-dom';
import { auth } from '../../config/firebase';
import { useAuth } from '../../contexts/AuthContext';
import { useLicense } from '../../contexts/LicenseContext';
import { createUser } from '../../api/users';
// import {
//   isOtpCooldownError,
//   sendSignupVerificationOtp,
//   verifySignupOtp,
// } from '../../api/auth';
import { fetchPublicSettings } from '../../api/settings';
import { useLandingTheme } from '../../hooks/useLandingTheme';
import { useCapstone } from '../../config/capstone';
import { normalizeTermsAndConditions } from '../../theme/settings';
import PasswordField from '../fields/PasswordField';
import {
  SIGNUP_GENDERS,
  signupAccountValidationSchema,
  signupHealthValidationSchema,
  signupPersonalValidationSchema,
  signupTermsValidationSchema,
  signupValidationSchema,
  // signupVerificationValidationSchema,
} from '../../utils/validation';
import { uploadHealthAttachments } from '../../services/healthAttachmentUpload';
import SignupHealthInfoStep from './SignupHealthInfoStep';
// import SignupVerifyEmailStep from './SignupVerifyEmailStep';
import TermsAndConditionsDialog from '../dialogs/TermsAndConditionsDialog';

// const STEPS = ['Personal details', 'Account', 'Verify email', 'Health information'];
const STEPS = ['Personal details', 'Account', 'Health information'];
const ACCOUNT_STEP = 1;
const HEALTH_STEP = 2;
// const VERIFY_STEP = 2;

const FIREBASE_ERROR_MESSAGES = {
  'auth/email-already-in-use': 'An account with this email already exists.',
  'auth/invalid-email': 'Please enter a valid email address.',
  'auth/weak-password': 'Password must be at least 6 characters.',
  'auth/network-request-failed': 'Network error. Please check your connection.',
  'auth/too-many-requests': 'Too many attempts. Please try again later.',
};

const INITIAL_VALUES = {
  firstName: '',
  middleName: '',
  lastName: '',
  gender: '',
  birthDate: '',
  email: '',
  password: '',
  confirmPassword: '',
  otp: '',
  allergies: '',
  medications: '',
  medicalHistory: '',
  healthAttachmentFiles: [],
  acceptedTerms: false,
};

const STEP_SCHEMAS = [
  signupPersonalValidationSchema,
  signupAccountValidationSchema,
  // signupVerificationValidationSchema,
  signupHealthValidationSchema,
];

function SignupStepper({ onError }) {
  const navigate = useNavigate();
  const { getUserToken } = useAuth();
  const { resolveLicenseAccess } = useLicense();
  const { isCapstone } = useCapstone();
  const {
    authPrimaryButton,
    authOutlinedButton,
    authForm,
    authSectionTitle,
    authSubheading,
    authLink,
  } = useLandingTheme();
  const [activeStep, setActiveStep] = useState(0);
  const [terms, setTerms] = useState([]);
  const [termsDialogOpen, setTermsDialogOpen] = useState(false);
  // const [otpSending, setOtpSending] = useState(false);
  // const [otpInfo, setOtpInfo] = useState('');
  // const [verifiedEmail, setVerifiedEmail] = useState('');

  useEffect(() => {
    let active = true;

    const loadTerms = async () => {
      try {
        const data = await fetchPublicSettings();
        if (active) {
          setTerms(normalizeTermsAndConditions(data?.termsAndConditions));
        }
      } catch {
        if (active) {
          setTerms([]);
        }
      }
    };

    loadTerms();

    return () => {
      active = false;
    };
  }, []);

  const publishedTerms = useMemo(
    () => terms.filter((term) => term.title?.trim() && term.details?.trim()),
    [terms],
  );

  const requiresTermsAcceptance = publishedTerms.length > 0;

  const validationSchema = useMemo(
    () => (
      requiresTermsAcceptance
        ? signupValidationSchema.concat(signupTermsValidationSchema)
        : signupValidationSchema
    ),
    [requiresTermsAcceptance],
  );

  const getStepSchema = (step) => {
    if (step === 0 && requiresTermsAcceptance) {
      return signupPersonalValidationSchema.concat(signupTermsValidationSchema);
    }
    return STEP_SCHEMAS[step];
  };

  const handleSubmit = async (values, { setSubmitting }) => {
    onError?.('');

    // const normalizedEmail = String(values.email || '').trim().toLowerCase();
    // if (verifiedEmail !== normalizedEmail) {
    //   onError?.('Verify your email with the code we sent before creating an account.');
    //   setSubmitting(false);
    //   return;
    // }

    let createdUser = null;

    try {
      const userCredential = await createUserWithEmailAndPassword(
        auth,
        values.email,
        values.password,
      );
      createdUser = userCredential.user;

      const idToken = await getUserToken(createdUser);

      const displayName = [values.firstName, values.lastName].filter(Boolean).join(' ').trim();

      const healthAttachments = values.healthAttachmentFiles?.length
        ? await uploadHealthAttachments(values.healthAttachmentFiles, createdUser.uid)
        : [];

      await createUser({
        uid: createdUser.uid,
        email: createdUser.email,
        displayName,
        firstName: values.firstName.trim(),
        middleName: values.middleName.trim(),
        lastName: values.lastName.trim(),
        gender: values.gender,
        birthDate: values.birthDate,
        allergies: values.allergies.trim(),
        medications: values.medications.trim(),
        medicalHistory: values.medicalHistory.trim(),
        healthAttachments,
        role: 'customer',
      });

      const access = isCapstone
        ? { licensed: true }
        : await resolveLicenseAccess({ authToken: idToken, live: false });

      if (isCapstone || access.licensed) {
        navigate('/dashboard', { replace: true });
      } else {
        navigate('/maintenance', { replace: true });
      }
    } catch (err) {
      if (createdUser) {
        try {
          await deleteUser(createdUser);
        } catch {
          // Profile creation failed; ignore cleanup errors.
        }
      }

      const message = FIREBASE_ERROR_MESSAGES[err.code]
        || err.message
        || 'Failed to create account. Please try again.';
      onError?.(message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Formik
      initialValues={INITIAL_VALUES}
      validationSchema={validationSchema}
      onSubmit={handleSubmit}
    >
      {({
        values,
        errors,
        touched,
        handleChange,
        handleBlur,
        handleSubmit,
        isSubmitting,
        setTouched,
        setErrors,
        setFieldValue,
      }) => {
        const handleNext = async () => {
          const stepSchema = getStepSchema(activeStep);

          const stepFields = activeStep === 0
            ? [
              'firstName',
              'middleName',
              'lastName',
              'gender',
              'birthDate',
              ...(requiresTermsAcceptance ? ['acceptedTerms'] : []),
            ]
            : activeStep === ACCOUNT_STEP
              ? ['email', 'password', 'confirmPassword']
              // : activeStep === VERIFY_STEP
              //   ? ['otp']
              : [
                  'allergies',
                  'medications',
                  'medicalHistory',
                  'healthAttachmentFiles',
                ];

          try {
            await stepSchema.validate(values, { abortEarly: false });
          } catch (validationError) {
            const nextErrors = {};
            const nextTouched = stepFields.reduce(
              (acc, field) => ({ ...acc, [field]: true }),
              {},
            );

            if (validationError.inner?.length) {
              validationError.inner.forEach((issue) => {
                if (issue.path) {
                  nextErrors[issue.path] = issue.message;
                  nextTouched[issue.path] = true;
                }
              });
            } else if (validationError.path) {
              nextErrors[validationError.path] = validationError.message;
              nextTouched[validationError.path] = true;
            }

            setErrors(nextErrors);
            setTouched(nextTouched, true);
            return;
          }

          onError?.('');

          // if (activeStep === ACCOUNT_STEP) {
          //   setOtpSending(true);
          //   try {
          //     const result = await sendSignupVerificationOtp(values.email);
          //     setOtpInfo(result.message || 'Verification code sent. Check your email.');
          //     setVerifiedEmail('');
          //     setFieldValue('otp', '');
          //   } catch (err) {
          //     if (!isOtpCooldownError(err)) {
          //       onError?.(err.message || 'Failed to send verification code.');
          //       return;
          //     }
          //     setOtpInfo(err.message);
          //   } finally {
          //     setOtpSending(false);
          //   }
          // }

          // if (activeStep === VERIFY_STEP) {
          //   try {
          //     await verifySignupOtp({ email: values.email, otp: values.otp });
          //     setVerifiedEmail(String(values.email || '').trim().toLowerCase());
          //   } catch (err) {
          //     onError?.(err.message || 'Invalid or expired verification code.');
          //     return;
          //   }
          // }

          setActiveStep((prev) => prev + 1);
        };

        // const handleResendOtp = async () => {
        //   if (!values.email || otpSending) return;
        //
        //   onError?.('');
        //   setOtpSending(true);
        //   try {
        //     const result = await sendSignupVerificationOtp(values.email);
        //     setOtpInfo(result.message || 'A new verification code was sent.');
        //     setVerifiedEmail('');
        //   } catch (err) {
        //     onError?.(err.message || 'Failed to resend verification code.');
        //   } finally {
        //     setOtpSending(false);
        //   }
        // };

        const handleBack = () => {
          setActiveStep((prev) => prev - 1);
        };

        const isLastStep = activeStep === STEPS.length - 1;

        return (
          <>
            <Box component="form" onSubmit={handleSubmit} noValidate sx={authForm}>
              <Stepper activeStep={activeStep} alternativeLabel sx={{ mb: 3 }}>
                {STEPS.map((label) => (
                  <Step key={label}>
                    <StepLabel>{label}</StepLabel>
                  </Step>
                ))}
              </Stepper>

              {activeStep === 0 && (
                <Box>
                  <Typography sx={{ ...authSectionTitle, mb: 0.5 }}>
                    Tell us about yourself
                  </Typography>
                  <Typography sx={{ ...authSubheading, mb: 2 }}>
                    We use this information to personalize your client profile.
                  </Typography>

                  <Stack spacing={2}>
                    <Stack direction={{ xs: 'column', sm: 'row' }} spacing={1.5}>
                      <TextField
                        fullWidth
                        label="First name"
                        name="firstName"
                        value={values.firstName}
                        onChange={handleChange}
                        onBlur={handleBlur}
                        error={touched.firstName && Boolean(errors.firstName)}
                        helperText={touched.firstName && errors.firstName}
                        autoComplete="given-name"
                      />
                      <TextField
                        fullWidth
                        label="Middle name"
                        name="middleName"
                        value={values.middleName}
                        onChange={handleChange}
                        onBlur={handleBlur}
                        error={touched.middleName && Boolean(errors.middleName)}
                        helperText={touched.middleName && errors.middleName}
                        autoComplete="additional-name"
                      />
                    </Stack>

                    <TextField
                      fullWidth
                      label="Last name"
                      name="lastName"
                      value={values.lastName}
                      onChange={handleChange}
                      onBlur={handleBlur}
                      error={touched.lastName && Boolean(errors.lastName)}
                      helperText={touched.lastName && errors.lastName}
                      autoComplete="family-name"
                    />

                    <TextField
                      select
                      fullWidth
                      label="Gender"
                      name="gender"
                      value={values.gender}
                      onChange={handleChange}
                      onBlur={handleBlur}
                      error={touched.gender && Boolean(errors.gender)}
                      helperText={touched.gender && errors.gender}
                    >
                      <MenuItem value="" disabled>
                        Select gender
                      </MenuItem>
                      {SIGNUP_GENDERS.map((option) => (
                        <MenuItem key={option.value} value={option.value}>
                          {option.label}
                        </MenuItem>
                      ))}
                    </TextField>

                    <TextField
                      fullWidth
                      label="Birth date"
                      name="birthDate"
                      type="date"
                      value={values.birthDate}
                      onChange={handleChange}
                      onBlur={handleBlur}
                      error={touched.birthDate && Boolean(errors.birthDate)}
                      helperText={touched.birthDate && errors.birthDate}
                      InputLabelProps={{ shrink: true }}
                      inputProps={{ max: new Date().toISOString().split('T')[0] }}
                    />

                    {requiresTermsAcceptance && (
                      <Box sx={{ pt: 0.5 }}>
                        <FormControlLabel
                          control={(
                            <Checkbox
                              name="acceptedTerms"
                              checked={values.acceptedTerms}
                              onChange={(event) => setFieldValue('acceptedTerms', event.target.checked)}
                              color="primary"
                            />
                          )}
                          label={(
                            <Typography variant="body2" component="span">
                              I agree to the{' '}
                              <Link
                                component="button"
                                type="button"
                                variant="body2"
                                onClick={() => setTermsDialogOpen(true)}
                                sx={{ ...authLink, fontWeight: 600, verticalAlign: 'baseline', cursor: 'pointer' }}
                              >
                                terms and conditions
                              </Link>
                            </Typography>
                          )}
                        />
                        {touched.acceptedTerms && errors.acceptedTerms && (
                          <FormHelperText error sx={{ ml: 1.75, mt: -0.5 }}>
                            {errors.acceptedTerms}
                          </FormHelperText>
                        )}
                      </Box>
                    )}
                  </Stack>
                </Box>
              )}

              {activeStep === 1 && (
                <Box>
                  <Typography sx={{ ...authSectionTitle, mb: 0.5 }}>
                    Create your login
                  </Typography>
                  <Typography sx={{ ...authSubheading, mb: 2 }}>
                    Choose an email and password to access your account.
                  </Typography>

                  <TextField
                    fullWidth
                    label="Email"
                    name="email"
                    type="email"
                    value={values.email}
                    onChange={(event) => {
                      handleChange(event);
                      // setVerifiedEmail('');
                      // setOtpInfo('');
                    }}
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
                    autoComplete="new-password"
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
                  />
                </Box>
              )}

              {/* {activeStep === VERIFY_STEP && (
                <SignupVerifyEmailStep
                  email={values.email}
                  otp={values.otp}
                  otpError={errors.otp}
                  otpTouched={touched.otp}
                  info={otpInfo}
                  sending={otpSending}
                  onOtpChange={handleChange}
                  onOtpBlur={handleBlur}
                  onResend={handleResendOtp}
                  headingSx={authSectionTitle}
                  subheadingSx={authSubheading}
                  linkSx={authLink}
                />
              )} */}

              {activeStep === HEALTH_STEP && (
                <SignupHealthInfoStep
                  allergies={values.allergies}
                  medications={values.medications}
                  medicalHistory={values.medicalHistory}
                  attachmentFiles={values.healthAttachmentFiles}
                  onAllergiesChange={(nextValue) => setFieldValue('allergies', nextValue)}
                  onMedicationsChange={(nextValue) => setFieldValue('medications', nextValue)}
                  onMedicalHistoryChange={(nextValue) => setFieldValue('medicalHistory', nextValue)}
                  onAttachmentFilesChange={(nextFiles) => setFieldValue('healthAttachmentFiles', nextFiles)}
                />
              )}

              <Stack direction="row" spacing={1.5} sx={{ mt: 3 }}>
                {activeStep > 0 && (
                  <Button
                    type="button"
                    variant="outlined"
                    size="large"
                    onClick={handleBack}
                    disabled={isSubmitting}
                    sx={{ ...authOutlinedButton, flex: 1 }}
                  >
                    Back
                  </Button>
                )}

                {!isLastStep ? (
                  <Button
                    type="button"
                    variant="contained"
                    disableElevation
                    size="large"
                    onClick={handleNext}
                    sx={{ ...authPrimaryButton, flex: 1 }}
                  >
                    Continue
                  </Button>
                ) : (
                  <Button
                    type="submit"
                    variant="contained"
                    disableElevation
                    size="large"
                    disabled={isSubmitting}
                    sx={{ ...authPrimaryButton, flex: 1 }}
                  >
                    {isSubmitting ? 'Creating account…' : 'Sign up'}
                  </Button>
                )}
              </Stack>

              <Divider sx={{ my: 3 }}>
                <Typography variant="caption" sx={authSubheading}>
                  Already have an account?
                </Typography>
              </Divider>

              <Button
                fullWidth
                variant="outlined"
                size="large"
                type="button"
                onClick={() => navigate('/login')}
                sx={authOutlinedButton}
              >
                Sign in
              </Button>
            </Box>

            <TermsAndConditionsDialog
              open={termsDialogOpen}
              onClose={() => setTermsDialogOpen(false)}
              terms={publishedTerms}
              onScrollComplete={() => setFieldValue('acceptedTerms', true)}
            />
          </>
        );
      }}
    </Formik>
  );
}

SignupStepper.propTypes = {
  onError: PropTypes.func,
};

export default SignupStepper;
