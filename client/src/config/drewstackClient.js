/**
 * DrewStack client app URL (upgrade / new system links)
 */

const DEFAULT_DREWSTACK_CLIENT_URL = 'https://drew-stack-client.vercel.app/login';

export const DREWSTACK_CLIENT_URL = String(
  import.meta.env.VITE_DREWSTACK_CLIENT_URL || DEFAULT_DREWSTACK_CLIENT_URL,
).trim();
