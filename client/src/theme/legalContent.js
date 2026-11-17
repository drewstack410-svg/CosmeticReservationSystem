import { brand } from './brand';
import { normalizeTermsAndConditions } from './settings';

export function applyLegalPlaceholders(text, company = {}) {
  const companyName = company.companyName || brand.companyName || brand.name;
  const email = company.email || '';

  return String(text || '')
    .replace(/\{\{companyName\}\}/g, companyName)
    .replace(/\{\{email\}\}/g, email);
}

export function legalSectionDetailsToParagraphs(details, company) {
  return applyLegalPlaceholders(details, company)
    .split(/\n\n+/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);
}

export function legalSectionsToDocumentSections(sections, company) {
  return sections
    .filter((section) => section.title?.trim() && section.details?.trim())
    .map((section) => ({
      title: applyLegalPlaceholders(section.title, company),
      paragraphs: legalSectionDetailsToParagraphs(section.details, company),
    }));
}

function newSectionId(prefix) {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID()}`;
  }
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

function createSection(id, title, details) {
  return { id, title, details };
}

export function getDefaultPrivacyPolicySections() {
  return [
    createSection(
      newSectionId('privacy'),
      'Introduction',
      '{{companyName}} ("we", "us", or "our") respects your privacy. This Privacy Policy explains how we collect, use, disclose, and safeguard your information when you use our laundry management platform, website, and related services.\n\nBy using our services, you agree to the collection and use of information in accordance with this policy.',
    ),
    createSection(
      newSectionId('privacy'),
      'Information we collect',
      'We may collect personal information you provide directly, such as your name, email address, phone number, business details, and delivery addresses.\n\nWe also collect usage data automatically, including device information, log data, and how you interact with our platform to improve performance and security.',
    ),
    createSection(
      newSectionId('privacy'),
      'How we use your information',
      'We use collected information to provide and maintain our services, process orders, manage accounts, communicate with you, and improve our platform.\n\nWe may also use your information to send service-related notices, respond to support requests, and comply with legal obligations.',
    ),
    createSection(
      newSectionId('privacy'),
      'Sharing your information',
      'We do not sell your personal information. We may share data with trusted service providers who assist in operating our platform, subject to confidentiality obligations.\n\nWe may disclose information when required by law or to protect the rights, property, or safety of our users and the public.',
    ),
    createSection(
      newSectionId('privacy'),
      'Data retention and security',
      'We retain personal information only as long as necessary for the purposes described in this policy or as required by law.\n\nWe implement reasonable administrative, technical, and physical safeguards to protect your data. However, no method of transmission over the internet is completely secure.',
    ),
    createSection(
      newSectionId('privacy'),
      'Your rights',
      'Depending on your location, you may have rights to access, correct, delete, or restrict processing of your personal information.\n\nTo exercise these rights or ask questions about this policy, contact us at {{email}}.',
    ),
    createSection(
      newSectionId('privacy'),
      'Changes to this policy',
      'We may update this Privacy Policy from time to time. Changes will be posted on this page with an updated "Last updated" date.\n\nContinued use of our services after changes constitutes acceptance of the revised policy.',
    ),
  ];
}

export function getDefaultTermsOfServiceSections() {
  return [
    createSection(
      newSectionId('terms'),
      'Agreement to terms',
      'These Terms of Service ("Terms") govern your access to and use of the {{companyName}} platform and related services. By creating an account or using our services, you agree to be bound by these Terms.\n\nIf you do not agree, you may not use our services.',
    ),
    createSection(
      newSectionId('terms'),
      'Accounts and eligibility',
      'You must provide accurate information when registering and keep your account credentials secure. You are responsible for all activity under your account.\n\nYou must be at least 18 years old or have legal authority to enter into these Terms on behalf of a business.',
    ),
    createSection(
      newSectionId('terms'),
      'Use of the platform',
      'You may use our platform only for lawful business purposes related to laundry and delivery operations.\n\nYou agree not to misuse the service, attempt unauthorized access, interfere with platform operation, or upload harmful or illegal content.',
    ),
    createSection(
      newSectionId('terms'),
      'Subscriptions and payments',
      'Some features may require a paid subscription or license. Fees, billing cycles, and renewal terms will be presented at the time of purchase.\n\nFailure to pay applicable fees may result in suspension or termination of access.',
    ),
    createSection(
      newSectionId('terms'),
      'Intellectual property',
      '{{companyName}} and its licensors retain all rights to the platform, software, branding, and content, except for data you submit through the service.\n\nYou retain ownership of your business data and grant us a limited license to process it solely to provide the services.',
    ),
    createSection(
      newSectionId('terms'),
      'Disclaimer of warranties',
      'Our services are provided "as is" and "as available" without warranties of any kind, whether express or implied, to the fullest extent permitted by law.\n\nWe do not guarantee uninterrupted or error-free operation.',
    ),
    createSection(
      newSectionId('terms'),
      'Limitation of liability',
      'To the maximum extent permitted by law, we shall not be liable for indirect, incidental, special, consequential, or punitive damages arising from your use of the platform.\n\nOur total liability for any claim related to the services shall not exceed the amount you paid us in the twelve months preceding the claim.',
    ),
    createSection(
      newSectionId('terms'),
      'Termination',
      'We may suspend or terminate access if you violate these Terms or if required for legal or security reasons.\n\nYou may stop using the service at any time. Provisions that by nature should survive termination will remain in effect.',
    ),
    createSection(
      newSectionId('terms'),
      'Contact',
      'Questions about these Terms may be sent to {{email}}.',
    ),
  ];
}

export function getDefaultCookiePolicySections() {
  return [
    createSection(
      newSectionId('cookies'),
      'What are cookies?',
      'Cookies are small text files stored on your device when you visit a website. They help websites remember preferences, keep you signed in, and understand how the site is used.\n\n{{companyName}} uses cookies and similar technologies to provide a secure and reliable experience.',
    ),
    createSection(
      newSectionId('cookies'),
      'Types of cookies we use',
      'Essential cookies are required for core functionality such as authentication, session management, and security. The platform may not work properly without them.\n\nFunctional cookies remember your preferences, such as theme or language settings, to improve your experience.\n\nAnalytics cookies help us understand usage patterns so we can improve performance and features. Where required, we will request consent before using non-essential cookies.',
    ),
    createSection(
      newSectionId('cookies'),
      'Third-party cookies',
      'Some integrated services, such as maps or payment providers, may set their own cookies when you interact with those features.\n\nWe do not control third-party cookies. Please review the policies of those providers for more information.',
    ),
    createSection(
      newSectionId('cookies'),
      'Managing cookies',
      'You can control or delete cookies through your browser settings. Blocking essential cookies may limit access to signed-in areas of the platform.\n\nIf your browser supports it, you may also use privacy modes or extensions to limit tracking.',
    ),
    createSection(
      newSectionId('cookies'),
      'Updates to this policy',
      'We may update this Cookie Policy when our practices change. The "Last updated" date at the top of this page will reflect the latest revision.\n\nFor questions about our use of cookies, contact us at {{email}}.',
    ),
  ];
}

export const LEGAL_DOCUMENT_KINDS = {
  privacyPolicy: {
    getDefaults: getDefaultPrivacyPolicySections,
  },
  termsOfService: {
    getDefaults: getDefaultTermsOfServiceSections,
  },
  cookiePolicy: {
    getDefaults: getDefaultCookiePolicySections,
  },
};

export function getLegalDefaultsFactory(kind) {
  return LEGAL_DOCUMENT_KINDS[kind]?.getDefaults || getDefaultPrivacyPolicySections;
}

export function getStoredLegalSections(legalContent, kind) {
  if (kind === 'privacyPolicy') return legalContent?.privacyPolicy;
  if (kind === 'termsOfService') return legalContent?.termsOfService;
  if (kind === 'cookiePolicy') return legalContent?.cookiePolicy;
  return [];
}

export function hasPublishedLegalSections(sections) {
  return Array.isArray(sections)
    && sections.some((section) => section.title?.trim() && section.details?.trim());
}

export function normalizeLegalContent(content) {
  if (!content || typeof content !== 'object') {
    return {
      privacyPolicy: [],
      termsOfService: [],
      cookiePolicy: [],
      updatedAt: null,
    };
  }

  return {
    privacyPolicy: normalizeTermsAndConditions(content.privacyPolicy),
    termsOfService: normalizeTermsAndConditions(content.termsOfService),
    cookiePolicy: normalizeTermsAndConditions(content.cookiePolicy),
    updatedAt: content.updatedAt || null,
  };
}

export function resolveLegalEditorSections(storedSections, defaultsFactory) {
  if (hasPublishedLegalSections(storedSections)) {
    return normalizeTermsAndConditions(storedSections);
  }

  return defaultsFactory();
}

export function resolveLegalDocumentSections(storedSections, defaultsFactory, company) {
  const sections = resolveLegalEditorSections(storedSections, defaultsFactory);
  return legalSectionsToDocumentSections(sections, company);
}

export function formatLegalUpdatedDate(value) {
  if (!value) return null;

  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return null;

  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

export function cloneDefaultLegalSections(sections) {
  return sections.map((section) => ({
    ...section,
    id: newSectionId(section.id.split('-')[0] || 'legal'),
  }));
}
