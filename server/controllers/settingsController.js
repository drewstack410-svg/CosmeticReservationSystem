/**
 * App settings controller (SMTP, terms & conditions, etc.)
 */

const crypto = require('crypto');
const settingsModel = require('../models/settings');
const { isCapstone } = require('../config/capstone');
const { getLicenseSystemId, isLicensingEnabled } = require('../config/license');
const { isAdminRole } = require('../middleware/requireRole');
const { clearTransporterCache, isEmailConfigured, sendPasswordResetOtpEmail } = require('../services/emailService');

const PASSWORD_MASK = '********';
const MAX_TERMS = 20;
const MAX_TITLE_LENGTH = 200;
const MAX_DETAILS_LENGTH = 10000;

function sanitizeSmtp(input = {}) {
  const port = Number(input.port);
  return {
    host: typeof input.host === 'string' ? input.host.trim() : '',
    port: Number.isFinite(port) && port > 0 ? port : 587,
    secure: Boolean(input.secure),
    user: typeof input.user === 'string' ? input.user.trim() : '',
    from: typeof input.from === 'string' ? input.from.trim() : '',
    appName: typeof input.appName === 'string' && input.appName.trim()
      ? input.appName.trim()
      : 'Your App Name',
  };
}

function sanitizeTermsAndConditions(items) {
  if (!Array.isArray(items)) return [];

  return items
    .slice(0, MAX_TERMS)
    .map((item) => {
      const title = typeof item?.title === 'string' ? item.title.trim().slice(0, MAX_TITLE_LENGTH) : '';
      const details = typeof item?.details === 'string' ? item.details.trim().slice(0, MAX_DETAILS_LENGTH) : '';
      const id = typeof item?.id === 'string' && item.id.trim()
        ? item.id.trim()
        : crypto.randomUUID();

      return { id, title, details };
    })
    .filter((item) => item.title && item.details);
}

function sanitizeLegalContent(input) {
  if (!input || typeof input !== 'object') {
    return {
      privacyPolicy: [],
      termsOfService: [],
      cookiePolicy: [],
      updatedAt: null,
    };
  }

  return {
    privacyPolicy: sanitizeTermsAndConditions(input.privacyPolicy),
    termsOfService: sanitizeTermsAndConditions(input.termsOfService),
    cookiePolicy: sanitizeTermsAndConditions(input.cookiePolicy),
    updatedAt: input.updatedAt || null,
  };
}

function toPublicSmtp(smtp) {
  if (!smtp) {
    return {
      host: '',
      port: 587,
      secure: false,
      user: '',
      from: '',
      appName: 'Your App Name',
      hasPassword: false,
    };
  }

  const sanitized = sanitizeSmtp(smtp);
  return {
    ...sanitized,
    hasPassword: Boolean(smtp.pass),
  };
}

function buildSettingsResponse(settings) {
  return {
    smtp: toPublicSmtp(settings?.smtp),
    termsAndConditions: sanitizeTermsAndConditions(settings?.termsAndConditions),
    legalContent: sanitizeLegalContent(settings?.legalContent),
    configured: false,
    updatedAt: settings?.updatedAt || null,
  };
}

async function getSettings(req, res) {
  try {
    const settings = await settingsModel.findDefault();
    const data = buildSettingsResponse(settings);
    data.configured = await isEmailConfigured();
    if (!isAdminRole(req.userProfile?.role)) {
      data.smtp = {
        host: '',
        port: 587,
        secure: false,
        user: '',
        from: '',
        appName: data.smtp?.appName || 'Your App Name',
        hasPassword: false,
      };
    }
    res.json({ success: true, data });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
}

async function getPublicSettings(req, res) {
  try {
    const settings = await settingsModel.findDefault();
    res.json({
      success: true,
      data: {
        termsAndConditions: sanitizeTermsAndConditions(settings?.termsAndConditions),
        legalContent: sanitizeLegalContent(settings?.legalContent),
        isCapstone: isCapstone(),
        licensingEnabled: isLicensingEnabled(),
        licenseSystemId: getLicenseSystemId(),
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
}

async function saveSettings(req, res) {
  try {
    const hasSmtp = req.body?.smtp && typeof req.body.smtp === 'object';
    const hasTerms = Array.isArray(req.body?.termsAndConditions);
    const hasLegal = req.body?.legalContent && typeof req.body.legalContent === 'object';

    if (!hasSmtp && !hasTerms && !hasLegal) {
      return res.status(400).json({
        success: false,
        error: 'Provide smtp, termsAndConditions, and/or legalContent to save.',
      });
    }

    let settings = await settingsModel.findDefault();

    if (hasSmtp && !isAdminRole(req.userProfile?.role)) {
      return res.status(403).json({
        success: false,
        error: 'Admin access required to change email settings',
        code: 'forbidden',
      });
    }

    if (hasSmtp) {
      const incoming = req.body.smtp;
      const sanitized = sanitizeSmtp(incoming);
      if (!sanitized.host || !sanitized.user) {
        return res.status(400).json({
          success: false,
          error: 'SMTP host and user are required.',
        });
      }

      const existing = await settingsModel.getSmtpSettings();
      const incomingPass = typeof incoming.pass === 'string' ? incoming.pass : '';
      const keepExistingPass = !incomingPass || incomingPass === PASSWORD_MASK;

      if (!keepExistingPass) {
        sanitized.pass = incomingPass;
      } else if (existing?.pass) {
        sanitized.pass = existing.pass;
      } else if (!incomingPass) {
        return res.status(400).json({
          success: false,
          error: 'SMTP password is required.',
        });
      }

      if (!sanitized.from) {
        sanitized.from = sanitized.user;
      }

      settings = await settingsModel.saveSmtp({
        smtp: sanitized,
        updatedBy: req.body?.updatedBy || req.userId || null,
      });

      clearTransporterCache();
    }

    if (hasTerms) {
      const termsAndConditions = sanitizeTermsAndConditions(req.body.termsAndConditions);
      settings = await settingsModel.saveTermsAndConditions({
        termsAndConditions,
        updatedBy: req.body?.updatedBy || req.userId || null,
      });
    }

    if (hasLegal) {
      const legalContent = sanitizeLegalContent({
        privacyPolicy: req.body.legalContent.privacyPolicy,
        termsOfService: req.body.legalContent.termsOfService,
        cookiePolicy: req.body.legalContent.cookiePolicy,
      });
      settings = await settingsModel.saveLegalContent({
        legalContent,
        updatedBy: req.body?.updatedBy || req.userId || null,
      });
    }

    const data = buildSettingsResponse(settings);
    data.configured = await isEmailConfigured();

    res.json({ success: true, data });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
}

async function sendTestEmail(req, res) {
  try {
    const email = req.auth?.email;
    if (!email) {
      return res.status(400).json({ success: false, error: 'No email on your account.' });
    }

    if (!(await isEmailConfigured())) {
      return res.status(503).json({
        success: false,
        error: 'SMTP is not configured. Save settings first.',
      });
    }

    await sendPasswordResetOtpEmail({
      email,
      otp: '123456',
      expiresMinutes: 10,
      subject: 'SMTP test',
      intro: 'This is a test email from your app SMTP settings.',
    });

    res.json({
      success: true,
      message: `Test email sent to ${email}.`,
    });
  } catch (err) {
    console.error('sendTestEmail:', err.message);
    res.status(500).json({
      success: false,
      error: err.message || 'Failed to send test email.',
    });
  }
}

module.exports = {
  getSettings,
  getPublicSettings,
  saveSettings,
  sendTestEmail,
  PASSWORD_MASK,
  sanitizeTermsAndConditions,
  sanitizeLegalContent,
};
