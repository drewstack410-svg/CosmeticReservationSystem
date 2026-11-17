const nodemailer = require('nodemailer');
const settingsModel = require('../models/settings');

let transporter = null;
let configSignature = null;

const SETTINGS_REQUIRED_MESSAGE =
  'SMTP is not configured. Save SMTP settings under Dashboard → Settings (avatar menu).';

async function resolveSmtpConfig() {
  const stored = await settingsModel.getSmtpSettings();
  if (!stored?.host || !stored?.user || !stored?.pass) {
    return null;
  }

  return {
    host: stored.host,
    port: Number(stored.port || 587),
    secure: Boolean(stored.secure),
    auth: { user: stored.user, pass: stored.pass },
    from: stored.from || stored.user,
    appName: stored.appName || 'Your App Name',
  };
}

function buildConfigSignature(config) {
  if (!config) return '';
  return [
    config.host,
    config.port,
    config.secure,
    config.auth?.user,
    config.auth?.pass,
  ].join('|');
}

function clearTransporterCache() {
  transporter = null;
  configSignature = null;
}

async function getTransporter() {
  const config = await resolveSmtpConfig();
  if (!config) {
    throw new Error(SETTINGS_REQUIRED_MESSAGE);
  }

  const signature = buildConfigSignature(config);
  if (transporter && configSignature === signature) {
    return { mailer: transporter, config };
  }

  transporter = nodemailer.createTransport({
    host: config.host,
    port: config.port,
    secure: config.secure,
    auth: config.auth,
  });
  configSignature = signature;

  return { mailer: transporter, config };
}

async function isEmailConfigured() {
  const config = await resolveSmtpConfig();
  return Boolean(config?.host && config?.auth?.user && config?.auth?.pass);
}

async function sendOtpEmail({
  email,
  otp,
  expiresMinutes = 10,
  subject,
  intro,
  purpose,
}) {
  const { mailer, config } = await getTransporter();
  const from = config.from || config.auth.user;
  const appName = config.appName || 'Your App Name';
  const purposeDefaults = purpose === 'reset'
    ? {
      subject: `${appName} password reset code`,
      intro: `Use this code to reset your ${appName} password:`,
    }
    : purpose === 'signup'
      ? {
        subject: `${appName} account verification code`,
        intro: `Use this code to verify your ${appName} account:`,
      }
      : {
        subject: `${appName} verification code`,
        intro: `Use this code to continue with ${appName}:`,
      };
  const mailSubject = subject || purposeDefaults.subject;
  const lead = intro || purposeDefaults.intro;

  await mailer.sendMail({
    from,
    to: email,
    subject: mailSubject,
    text: [
      lead,
      '',
      `Your verification code is: ${otp}`,
      '',
      `This code expires in ${expiresMinutes} minutes.`,
      'If you did not request this, you can ignore this email.',
    ].join('\n'),
    html: `
      <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #0f172a;">
        <p>${lead}</p>
        <p style="font-size: 28px; font-weight: 700; letter-spacing: 0.2em; margin: 16px 0;">${otp}</p>
        <p style="color: #64748b;">This code expires in ${expiresMinutes} minutes.</p>
        <p style="color: #64748b;">If you did not request this, you can ignore this email.</p>
      </div>
    `,
  });
}

async function sendPasswordResetOtpEmail(options) {
  return sendOtpEmail({ ...options, purpose: 'reset' });
}

async function sendSignupVerificationOtpEmail(options) {
  return sendOtpEmail({ ...options, purpose: 'signup' });
}

/**
 * Notify a client that clinic staff assigned a specialist for their booking.
 */
async function sendAppointmentDoctorAssignedEmail({
  email,
  clientName = '',
  doctor = '',
  service = '',
  date = '',
  timeSlot = '',
}) {
  const to = String(email || '').trim();
  if (!to) return false;

  const configured = await isEmailConfigured();
  if (!configured) return false;

  const { mailer, config } = await getTransporter();
  const from = config.from || config.auth.user;
  const appName = config.appName || 'POSE Aesthetic Clinic';
  const name = String(clientName || '').trim() || 'there';
  const specialist = String(doctor || '').trim() || 'your specialist';
  const serviceLabel = String(service || '').trim() || 'your appointment';
  const schedule = [String(date || '').trim(), String(timeSlot || '').trim()]
    .filter(Boolean)
    .join(' at ');

  const subject = `${appName}: specialist assigned for your appointment`;
  const textLines = [
    `Hi ${name},`,
    '',
    `Good news — we've assigned ${specialist} for ${serviceLabel}.`,
    schedule ? `Schedule: ${schedule}.` : null,
    '',
    'You can review this booking in the POSE mobile app.',
    '',
    `— ${appName}`,
  ].filter((line) => line != null);

  await mailer.sendMail({
    from,
    to,
    subject,
    text: textLines.join('\n'),
    html: `
      <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #0f172a;">
        <p>Hi ${name},</p>
        <p>Good news — we've assigned <strong>${specialist}</strong> for
          <strong>${serviceLabel}</strong>.</p>
        ${schedule ? `<p><strong>Schedule:</strong> ${schedule}</p>` : ''}
        <p style="color: #64748b;">You can review this booking in the POSE mobile app.</p>
        <p style="color: #64748b;">— ${appName}</p>
      </div>
    `,
  });

  return true;
}

/**
 * 24-hour appointment reminder for the client.
 */
async function sendAppointmentReminderEmail({
  email,
  clientName = '',
  service = '',
  date = '',
  timeSlot = '',
  doctor = '',
}) {
  const to = String(email || '').trim();
  if (!to) return false;

  const configured = await isEmailConfigured();
  if (!configured) return false;

  const { mailer, config } = await getTransporter();
  const from = config.from || config.auth.user;
  const appName = config.appName || 'POSE Aesthetic Clinic';
  const name = String(clientName || '').trim() || 'there';
  const serviceLabel = String(service || '').trim() || 'your appointment';
  const schedule = [String(date || '').trim(), String(timeSlot || '').trim()]
    .filter(Boolean)
    .join(' at ');
  const specialist = String(doctor || '').trim();

  const subject = `${appName}: reminder — your appointment is within 24 hours`;
  const textLines = [
    `Hi ${name},`,
    '',
    `This is a friendly reminder that your ${serviceLabel} is coming up within 24 hours.`,
    schedule ? `Schedule: ${schedule}.` : null,
    specialist ? `Specialist: ${specialist}.` : null,
    '',
    'Please arrive a little early. If you need to reschedule, contact the clinic as soon as you can.',
    '',
    `— ${appName}`,
  ].filter((line) => line != null);

  await mailer.sendMail({
    from,
    to,
    subject,
    text: textLines.join('\n'),
    html: `
      <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #0f172a;">
        <p>Hi ${name},</p>
        <p>This is a friendly reminder that your
          <strong>${serviceLabel}</strong> is coming up within 24 hours.</p>
        ${schedule ? `<p><strong>Schedule:</strong> ${schedule}</p>` : ''}
        ${specialist ? `<p><strong>Specialist:</strong> ${specialist}</p>` : ''}
        <p>Please arrive a little early. If you need to reschedule, contact the clinic as soon as you can.</p>
        <p style="color: #64748b;">— ${appName}</p>
      </div>
    `,
  });

  return true;
}

module.exports = {
  sendOtpEmail,
  sendPasswordResetOtpEmail,
  sendSignupVerificationOtpEmail,
  sendAppointmentDoctorAssignedEmail,
  sendAppointmentReminderEmail,
  isEmailConfigured,
  clearTransporterCache,
  SETTINGS_REQUIRED_MESSAGE,
};
