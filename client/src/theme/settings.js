export const SMTP_PASSWORD_MASK = '********';

function newTermId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `term-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

export const defaultSmtpSettings = {
  host: '',
  port: 587,
  secure: false,
  user: '',
  from: '',
  appName: 'Your App Name',
  hasPassword: false,
};

export function normalizeSmtpSettings(smtp) {
  if (!smtp || typeof smtp !== 'object') {
    return { ...defaultSmtpSettings };
  }

  const port = Number(smtp.port);
  return {
    host: typeof smtp.host === 'string' ? smtp.host : '',
    port: Number.isFinite(port) && port > 0 ? port : 587,
    secure: Boolean(smtp.secure),
    user: typeof smtp.user === 'string' ? smtp.user : '',
    from: typeof smtp.from === 'string' ? smtp.from : '',
    appName: typeof smtp.appName === 'string' && smtp.appName.trim()
      ? smtp.appName.trim()
      : 'Your App Name',
    hasPassword: Boolean(smtp.hasPassword),
  };
}

export function normalizeTermsItem(item) {
  return {
    id: typeof item?.id === 'string' && item.id.trim() ? item.id.trim() : newTermId(),
    title: typeof item?.title === 'string' ? item.title : '',
    details: typeof item?.details === 'string' ? item.details : '',
  };
}

export function normalizeTermsAndConditions(items) {
  if (!Array.isArray(items)) return [];
  return items.map(normalizeTermsItem);
}

export function createEmptyTerm() {
  return normalizeTermsItem({ id: newTermId(), title: '', details: '' });
}
