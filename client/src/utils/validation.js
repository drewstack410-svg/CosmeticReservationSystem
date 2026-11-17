import * as yup from 'yup';
import { defaultPalette, isPaletteFieldVisible, paletteFieldGroups } from '../theme/colors';
import { stripHtml } from './richText';

/**
 * Yup Validation Schemas
 */

// Login validation schema
export const loginValidationSchema = yup.object({
  email: yup
    .string()
    .email('Please enter a valid email address')
    .required('Email is required'),
  password: yup
    .string()
    .min(6, 'Password must be at least 6 characters')
    .max(128, 'Password must be less than 128 characters')
    .required('Password is required'),
});

// Forgot password — send OTP
export const forgotPasswordSendOtpSchema = yup.object({
  email: yup
    .string()
    .email('Please enter a valid email address')
    .required('Email is required'),
});

// Forgot password — verify OTP and set new password
export const forgotPasswordResetSchema = yup.object({
  email: yup
    .string()
    .email('Please enter a valid email address')
    .required('Email is required'),
  otp: yup
    .string()
    .matches(/^\d{6}$/, 'Enter the 6-digit verification code')
    .required('Verification code is required'),
  password: yup
    .string()
    .min(6, 'Password must be at least 6 characters')
    .max(128, 'Password must be less than 128 characters')
    .required('Password is required'),
  confirmPassword: yup
    .string()
    .oneOf([yup.ref('password'), null], 'Passwords do not match')
    .required('Please confirm your password'),
});

/** @deprecated Use forgotPasswordSendOtpSchema */
export const forgotPasswordValidationSchema = forgotPasswordSendOtpSchema;

// Signup — personal details (step 1)
export const SIGNUP_GENDERS = [
  { value: 'male', label: 'Male' },
  { value: 'female', label: 'Female' },
  { value: 'other', label: 'Other' },
  { value: 'prefer_not_to_say', label: 'Prefer not to say' },
];

const signupNameField = (label, { required = false } = {}) => {
  let schema = yup
    .string()
    .trim()
    .max(50, `${label} must be less than 50 characters`);

  if (required) {
    schema = schema.required(`${label} is required`);
  } else {
    schema = schema.default('');
  }

  return schema;
};

export const signupPersonalValidationSchema = yup.object({
  firstName: signupNameField('First name', { required: true }),
  middleName: signupNameField('Middle name'),
  lastName: signupNameField('Last name', { required: true }),
  gender: yup
    .string()
    .oneOf(
      SIGNUP_GENDERS.map((option) => option.value),
      'Please select a gender',
    )
    .required('Gender is required'),
  birthDate: yup
    .string()
    .required('Birth date is required')
    .test('valid-date', 'Enter a valid birth date', (value) => {
      if (!value) return false;
      const date = new Date(value);
      return !Number.isNaN(date.getTime());
    })
    .test('not-future', 'Birth date cannot be in the future', (value) => {
      if (!value) return false;
      const date = new Date(value);
      return date <= new Date();
    }),
});

export const signupAccountValidationSchema = yup.object({
  email: yup
    .string()
    .email('Please enter a valid email address')
    .required('Email is required'),
  password: yup
    .string()
    .min(6, 'Password must be at least 6 characters')
    .max(128, 'Password must be less than 128 characters')
    .required('Password is required'),
  confirmPassword: yup
    .string()
    .oneOf([yup.ref('password'), null], 'Passwords do not match')
    .required('Please confirm your password'),
});

export const signupVerificationValidationSchema = yup.object({
  otp: yup
    .string()
    .matches(/^\d{6}$/, 'Enter the 6-digit verification code')
    .required('Verification code is required'),
});

// Signup validation schema (all steps)
export const addressValidationSchema = yup.object({
  id: yup.string().required(),
  contactFullName: yup
    .string()
    .trim()
    .required('Contact full name is required')
    .max(100, 'Name must be less than 100 characters'),
  phone: yup
    .string()
    .trim()
    .required('Phone number is required')
    .matches(/^[\d\s\-\+\(\)]+$/, 'Please enter a valid phone number')
    .test('min-digits', 'Phone number must be at least 10 digits', (value) => {
      if (!value) return false;
      return value.replace(/\D/g, '').length >= 10;
    }),
  streetName: yup
    .string()
    .trim()
    .required('Street name is required')
    .max(120, 'Street name must be less than 120 characters'),
  building: yup.string().trim().max(80, 'Building must be less than 80 characters').default(''),
  houseNo: yup.string().trim().max(40, 'House no. must be less than 40 characters').default(''),
  formattedAddress: yup
    .string()
    .trim()
    .required('Please search and select an address from the suggestions'),
  isDefault: yup.boolean().default(false),
});

export const signupHealthValidationSchema = yup.object({
  allergies: yup
    .string()
    .trim()
    .max(500, 'Allergies must be less than 500 characters')
    .default(''),
  medications: yup
    .string()
    .trim()
    .max(500, 'Medications must be less than 500 characters')
    .default(''),
  medicalHistory: yup
    .string()
    .trim()
    .max(2000, 'Medical history must be less than 2000 characters')
    .default(''),
  healthAttachmentFiles: yup.array().default([]),
});

export const signupTermsValidationSchema = yup.object({
  acceptedTerms: yup
    .boolean()
    .oneOf([true], 'You must accept the terms and conditions')
    .required('You must accept the terms and conditions'),
});

export const signupValidationSchema = signupPersonalValidationSchema
  .concat(signupAccountValidationSchema)
  // .concat(signupVerificationValidationSchema)
  .concat(signupHealthValidationSchema);

// Name validation schema (for future use)
export const nameValidationSchema = yup.object({
  name: yup
    .string()
    .min(2, 'Name must be at least 2 characters')
    .max(50, 'Name must be less than 50 characters')
    .matches(/^[a-zA-Z\s]+$/, 'Name must contain only letters and spaces')
    .required('Name is required'),
});

// Phone validation schema (for future use)
export const phoneValidationSchema = yup.object({
  phone: yup
    .string()
    .matches(/^[\d\s\-\+\(\)]+$/, 'Please enter a valid phone number')
    .test('min-digits', 'Phone number must be at least 10 digits', (value) => {
      if (!value) return false;
      return value.replace(/\D/g, '').length >= 10;
    })
    .required('Phone number is required'),
});

// Contact form validation schema (for future use)
export const contactValidationSchema = yup.object({
  name: yup
    .string()
    .min(2, 'Name must be at least 2 characters')
    .required('Name is required'),
  email: yup
    .string()
    .email('Please enter a valid email address')
    .required('Email is required'),
  message: yup
    .string()
    .min(10, 'Message must be at least 10 characters')
    .max(500, 'Message must be less than 500 characters')
    .required('Message is required'),
});

// Profile update validation schema (for future use)
export const profileValidationSchema = yup.object({
  displayName: yup
    .string()
    .min(2, 'Display name must be at least 2 characters')
    .max(50, 'Display name must be less than 50 characters')
    .required('Display name is required'),
  email: yup
    .string()
    .email('Please enter a valid email address')
    .required('Email is required'),
  phone: yup
    .string()
    .matches(/^[\d\s\-\+\(\)]+$/, 'Please enter a valid phone number')
    .test('min-digits', 'Phone number must be at least 10 digits', (value) => {
      if (!value) return true; // Phone is optional
      return value.replace(/\D/g, '').length >= 10;
    })
    .nullable(),
});

/** Letters, spaces, hyphens, apostrophes only — no digits. */
const STAFF_NAME_MAX = 40;
const STAFF_NAME_PATTERN = /^[A-Za-zÀ-ÖØ-öø-ÿ\s'.-]*$/;

const staffNameField = (label) =>
  yup
    .string()
    .trim()
    .max(STAFF_NAME_MAX, `${label} must be at most ${STAFF_NAME_MAX} characters`)
    .matches(
      STAFF_NAME_PATTERN,
      `${label} can only contain letters (no numbers)`,
    )
    .default('');

export { STAFF_NAME_MAX };

const staffSharedFields = {
  firstName: staffNameField('First name'),
  middleName: staffNameField('Middle name'),
  lastName: staffNameField('Last name')
    .test('name-required', 'First or last name is required', function validateName(value) {
      return Boolean(this.parent.firstName?.trim() || value?.trim());
    }),
  role: yup.string().required('Role is required'),
  specialties: yup
    .array()
    .of(
      yup
        .string()
        .trim()
        .max(120, 'Each specialty must be less than 120 characters'),
    )
    .default([])
    .when('role', {
      is: 'doctor',
      then: (schema) => schema.min(1, 'At least one specialty is required for doctors'),
      otherwise: (schema) => schema,
    }),
  showOnLandingPage: yup.boolean().default(false),
  landingDescription: yup
    .string()
    .trim()
    .max(500, 'Description must be less than 500 characters')
    .default(''),
};

function isDoctorRoleValue(role) {
  return String(role || '').trim().toLowerCase() === 'doctor';
}

/**
 * Create staff validation schema.
 * In capstone mode, doctors are profiles without a login, so password is omitted.
 */
export function buildCreateStaffValidationSchema({ omitDoctorPassword = false } = {}) {
  const passwordRequired = (role) => !(omitDoctorPassword && isDoctorRoleValue(role));

  return yup.object({
    ...staffSharedFields,
    email: yup
      .string()
      .trim()
      .email('Please enter a valid email address')
      .required('Email is required'),
    password: yup.string().when('role', {
      is: passwordRequired,
      then: (schema) => schema
        .min(6, 'Password must be at least 6 characters')
        .max(128, 'Password must be less than 128 characters')
        .required('Password is required'),
      otherwise: (schema) => schema.notRequired(),
    }),
    confirmPassword: yup.string().when('role', {
      is: passwordRequired,
      then: (schema) => schema
        .oneOf([yup.ref('password'), null], 'Passwords do not match')
        .required('Please confirm your password'),
      otherwise: (schema) => schema.notRequired(),
    }),
  });
}

export const createStaffValidationSchema = buildCreateStaffValidationSchema();

// Update staff validation schema
export const updateStaffValidationSchema = yup.object({
  ...staffSharedFields,
});

// Update customer validation schema
export const updateCustomerValidationSchema = yup.object({
  firstName: staffNameField('First name'),
  middleName: staffNameField('Middle name'),
  lastName: staffNameField('Last name')
    .test('name-required', 'First or last name is required', function validateName(value) {
      return Boolean(this.parent.firstName?.trim() || value?.trim());
    }),
});

export const LEGAL_SECTION_MAX_COUNT = 20;
export const LEGAL_TITLE_MAX_LENGTH = 200;
export const LEGAL_DETAILS_MIN_LENGTH = 10;
export const LEGAL_DETAILS_MAX_LENGTH = 10000;

/**
 * Validate legality section drafts. Empty arrays are allowed.
 * Returns per-section field errors keyed by index.
 */
export function validateLegalSections(sections = [], { requireAtLeastOne = false } = {}) {
  const items = Array.isArray(sections) ? sections : [];
  const sectionErrors = {};

  
  if (items.length > LEGAL_SECTION_MAX_COUNT) {
    return {
      valid: false,
      sectionErrors,
      formError: `You can add up to ${LEGAL_SECTION_MAX_COUNT} sections.`,
    };
  }

  if (requireAtLeastOne && items.length === 0) {
    return {
      valid: false,
      sectionErrors,
      formError: 'Add at least one section.',
    };
  }

  items.forEach((section, index) => {
    const title = String(section?.title || '').trim();
    const details = String(section?.details || '').trim();
    const row = {};

    if (!title && !details) {
      row.title = 'Complete this section or remove it';
      row.details = 'Details are required';
    } else {
      if (!title) {
        row.title = 'Title is required';
      } else if (title.length > LEGAL_TITLE_MAX_LENGTH) {
        row.title = `Title must be less than ${LEGAL_TITLE_MAX_LENGTH} characters`;
      }

      if (!details) {
        row.details = 'Details are required';
      } else if (details.length < LEGAL_DETAILS_MIN_LENGTH) {
        row.details = `Details must be at least ${LEGAL_DETAILS_MIN_LENGTH} characters`;
      } else if (details.length > LEGAL_DETAILS_MAX_LENGTH) {
        row.details = `Details must be less than ${LEGAL_DETAILS_MAX_LENGTH} characters`;
      }
    }

    if (Object.keys(row).length > 0) {
      sectionErrors[index] = row;
    }
  });

  return {
    valid: Object.keys(sectionErrors).length === 0,
    sectionErrors,
    formError: '',
  };
}

export const THEME_COMPANY_NAME_MAX = 100;
export const THEME_TAGLINE_MAX = 120;
export const THEME_LOGO_ALT_MAX = 120;
export const THEME_RICH_TEXT_MIN = 10;
export const THEME_RICH_TEXT_MAX = 10000;
export const THEME_HERO_TITLE_MAX = 200;
export const THEME_HERO_DESCRIPTION_MAX = 500;
export const THEME_FIELD_MAX = 120;
export const THEME_PALETTE_VALUE_MAX = 500;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const URL_PATTERN = /^https?:\/\/.+/i;
const HEX_COLOR_PATTERN = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;
const RGB_COLOR_PATTERN = /^rgba?\([^)]+\)$/i;

function isThemeColorValue(value) {
  return HEX_COLOR_PATTERN.test(value) || RGB_COLOR_PATTERN.test(value);
}

function plainRichTextLength(value) {
  return stripHtml(value).length;
}

/**
 * Validate theme profile + palette before save.
 * Returns fieldErrors keyed by profile field, plus fieldErrors.palette for palette keys.
 */
export function validateThemeSettings({ profile = {}, palette: paletteDraft = {} } = {}) {
  const fieldErrors = {};
  const paletteErrors = {};

  const companyName = String(profile.companyName || '').trim();
  if (!companyName) {
    fieldErrors.companyName = 'Company name is required';
  } else if (companyName.length > THEME_COMPANY_NAME_MAX) {
    fieldErrors.companyName = `Company name must be less than ${THEME_COMPANY_NAME_MAX} characters`;
  }

  const tagline = String(profile.tagline || '').trim();
  if (tagline.length > THEME_TAGLINE_MAX) {
    fieldErrors.tagline = `Tagline must be less than ${THEME_TAGLINE_MAX} characters`;
  }

  const logoAlt = String(profile.logoAlt || '').trim();
  if (logoAlt.length > THEME_LOGO_ALT_MAX) {
    fieldErrors.logoAlt = `Logo alt text must be less than ${THEME_LOGO_ALT_MAX} characters`;
  }

  ['ourStory', 'mission', 'vision'].forEach((key) => {
    const length = plainRichTextLength(profile[key]);
    if (length > 0 && length < THEME_RICH_TEXT_MIN) {
      fieldErrors[key] = `Must be at least ${THEME_RICH_TEXT_MIN} characters`;
    }
    if (length > THEME_RICH_TEXT_MAX) {
      fieldErrors[key] = `Must be less than ${THEME_RICH_TEXT_MAX} characters`;
    }
  });

  const email = String(profile.email || '').trim();
  if (!email) {
    fieldErrors.email = 'Email is required';
  } else if (!EMAIL_PATTERN.test(email)) {
    fieldErrors.email = 'Enter a valid email address';
  }

  const phone = String(profile.phone || '').trim();
  if (phone && phone.replace(/\D/g, '').length < 10) {
    fieldErrors.phone = 'Phone number must be at least 10 digits';
  }

  ['address', 'city', 'hours'].forEach((key) => {
    const value = String(profile[key] || '').trim();
    if (value.length > THEME_FIELD_MAX) {
      fieldErrors[key] = `Must be less than ${THEME_FIELD_MAX} characters`;
    }
  });

  const mapEmbedUrl = String(profile.mapEmbedUrl || '').trim();
  if (mapEmbedUrl && !URL_PATTERN.test(mapEmbedUrl)) {
    fieldErrors.mapEmbedUrl = 'Enter a valid URL starting with http:// or https://';
  }

  const directionsUrl = String(profile.directionsUrl || '').trim();
  if (directionsUrl && !URL_PATTERN.test(directionsUrl)) {
    fieldErrors.directionsUrl = 'Enter a valid URL starting with http:// or https://';
  }

  ['facebookUrl', 'twitterUrl', 'tiktokUrl', 'instagramUrl'].forEach((key) => {
    const value = String(profile[key] || '').trim();
    if (value && !URL_PATTERN.test(value)) {
      fieldErrors[key] = 'Enter a valid URL starting with http:// or https://';
    }
    if (value.length > THEME_FIELD_MAX) {
      fieldErrors[key] = `Must be less than ${THEME_FIELD_MAX} characters`;
    }
  });

  const heroTitle = String(profile.hero?.title || '').trim();
  const heroDescription = String(profile.hero?.description || '').trim();
  if (!heroTitle) {
    fieldErrors.heroTitle = 'Hero headline is required';
  } else if (heroTitle.length > THEME_HERO_TITLE_MAX) {
    fieldErrors.heroTitle = `Headline must be less than ${THEME_HERO_TITLE_MAX} characters`;
  }

  if (!heroDescription) {
    fieldErrors.heroDescription = 'Hero description is required';
  } else if (heroDescription.length > THEME_HERO_DESCRIPTION_MAX) {
    fieldErrors.heroDescription = `Description must be less than ${THEME_HERO_DESCRIPTION_MAX} characters`;
  }

  const paletteGroups = paletteFieldGroups;

  paletteGroups.forEach((group) => {
    group.fields.forEach((field) => {
      if (!isPaletteFieldVisible(field, paletteDraft)) return;

      const value = String(paletteDraft[field.key] ?? defaultPalette[field.key] ?? '').trim();
      if (!value) {
        paletteErrors[field.key] = `${field.label} is required`;
        return;
      }
      if (field.type === 'color' && !isThemeColorValue(value)) {
        paletteErrors[field.key] = 'Enter a valid color (hex or rgba)';
        return;
      }
      if (field.type === 'select') {
        const allowed = (field.options || []).map((option) => option.value);
        if (!allowed.includes(value)) {
          paletteErrors[field.key] = 'Select a valid option';
        }
        return;
      }
      if (value.length > THEME_PALETTE_VALUE_MAX) {
        paletteErrors[field.key] = `Must be less than ${THEME_PALETTE_VALUE_MAX} characters`;
      }
    });
  });

  if (Object.keys(paletteErrors).length > 0) {
    fieldErrors.palette = paletteErrors;
  }

  const valid = Object.keys(fieldErrors).length === 0;

  return {
    valid,
    fieldErrors,
    paletteErrors,
    formError: valid ? '' : 'Fix the highlighted fields before saving.',
  };
}
