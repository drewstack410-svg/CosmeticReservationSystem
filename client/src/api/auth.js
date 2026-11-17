import { AUTH_SESSION_URL, API_BASE_URL, apiRequest } from '../config/api';

const FORGOT_PASSWORD_SEND_OTP_URL = `${API_BASE_URL}/api/auth/forgot-password/send-otp`;
const FORGOT_PASSWORD_RESET_URL = `${API_BASE_URL}/api/auth/forgot-password/reset`;
const SIGNUP_SEND_OTP_URL = `${API_BASE_URL}/api/auth/signup/send-otp`;
const SIGNUP_VERIFY_OTP_URL = `${API_BASE_URL}/api/auth/signup/verify-otp`;

export async function fetchSession() {
  const json = await apiRequest(AUTH_SESSION_URL, { method: 'GET' });
  return json.data ?? null;
}

export async function sendForgotPasswordOtp(email) {
  const json = await apiRequest(
    FORGOT_PASSWORD_SEND_OTP_URL,
    {
      method: 'POST',
      body: JSON.stringify({ email }),
    },
    { skipAuth: true },
  );
  return json;
}

export async function resetPasswordWithOtp({ email, otp, password }) {
  const json = await apiRequest(
    FORGOT_PASSWORD_RESET_URL,
    {
      method: 'POST',
      body: JSON.stringify({ email, otp, password }),
    },
    { skipAuth: true },
  );
  return json;
}

export async function sendSignupVerificationOtp(email) {
  const json = await apiRequest(
    SIGNUP_SEND_OTP_URL,
    {
      method: 'POST',
      body: JSON.stringify({ email }),
    },
    { skipAuth: true },
  );
  return json;
}

export async function verifySignupOtp({ email, otp }) {
  const json = await apiRequest(
    SIGNUP_VERIFY_OTP_URL,
    {
      method: 'POST',
      body: JSON.stringify({ email, otp }),
    },
    { skipAuth: true },
  );
  return json;
}

export function isOtpCooldownError(error) {
  return /please wait \d+ seconds/i.test(error?.message || '');
}
