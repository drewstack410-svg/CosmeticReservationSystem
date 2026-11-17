import { brand } from './brand';
import { defaultHero, defaultAuthAds } from './hero';
import { defaultLandingContent } from './landing';
import { stripHtml } from '../utils/richText';

const defaultOurStory = `Tell your story here.

• How did your laundry business start?
• What problem were you trying to solve?
• What makes your shop different today?

Use separate paragraphs for each part. The first lines appear as a preview on your landing page; the full story opens when visitors click "View More".`;

const defaultMission = `Write your mission statement.

Explain what your company does every day, who you serve, and the value you bring to customers and staff.

Example: "To provide reliable laundry service with clear updates from drop-off to pickup."`;

const defaultVision = `Write your vision.

Describe the future you are working toward — how you want your business, team, and community to grow over time.

Example: "To be the most trusted laundry service in our area, known for speed, care, and consistency."`;

/**
 * Default company profile — used when nothing is saved in Firestore (theme/profile).
 */
export const defaultCompany = {
  tagline: brand.tagline,
  companyName: brand.companyName,
  ourStory: defaultOurStory,
  mission: defaultMission,
  vision: defaultVision,
  logoSrc: brand.logo.src,
  logoAlt: `${brand.name} logo`,
  showWordmark: brand.showWordmark,
  email: 'sample@example.com',
  phone: '+1 (000) 000-0000',
  address: '123 Sample Street',
  city: 'Sample City, ST 00000',
  hours: 'Mon – Sat: 9:00 AM – 5:00 PM',
  mapEmbedUrl:
    'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3799.748844298097!2d120.94788251059106!3d14.652397485781089!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3397b5dff4cd64cd%3A0xe711d89e2266d192!2sPose%20Beauty%20Lounge!5e1!3m2!1sen!2sph!4v1792797736853!5m2!1sen!2sph',
  directionsUrl: 'https://www.google.com/maps/place/Pose+Beauty+Lounge/@14.6523975,120.9504628,17z',
  facebookUrl: '',
  twitterUrl: '',
  tiktokUrl: '',
  instagramUrl: '',
  hero: defaultHero,
  authAds: defaultAuthAds,
  landing: defaultLandingContent,
};

export const companyFieldGroups = [
  {
    title: 'About us',
    fields: [
      {
        key: 'ourStory',
        label: 'Our story',
        type: 'richtext',
        richText: true,
        helperText: 'Shown on the landing About section. Use paragraphs; the opening text is the preview.',
      },
      {
        key: 'mission',
        label: 'Mission',
        type: 'richtext',
        richText: true,
        helperText: 'Your purpose — what you do every day and who you serve.',
      },
      {
        key: 'vision',
        label: 'Vision',
        type: 'richtext',
        richText: true,
        helperText: 'Your long-term goal — where you want the business to go.',
      },
    ],
  },
  {
    title: 'Landing page',
    fields: [
      {
        key: 'landing.storyImage',
        label: 'Our story image URL',
        type: 'text',
        helperText: 'Hero image for the About section on the landing page.',
      },
      {
        key: 'landing.servicesSection.eyebrow',
        label: 'Services section eyebrow',
        type: 'text',
        helperText: 'Small label above the services title.',
      },
      {
        key: 'landing.servicesSection.title',
        label: 'Services section title',
        type: 'text',
        helperText: 'Main heading for the services block on the landing page.',
      },
      {
        key: 'landing.servicesSection.subtitle',
        label: 'Services section subtitle',
        type: 'text',
        multiline: true,
      },
      {
        key: 'landing.aboutSection.title',
        label: 'About section title',
        type: 'text',
      },
      {
        key: 'landing.aboutSection.subtitle',
        label: 'About section subtitle',
        type: 'text',
        multiline: true,
      },
      {
        key: 'landing.ctaSection.title',
        label: 'CTA banner title',
        type: 'text',
      },
      {
        key: 'landing.ctaSection.subtitle',
        label: 'CTA banner subtitle',
        type: 'text',
        multiline: true,
      },
      {
        key: 'landing.ctaSection.buttonLabel',
        label: 'CTA button label',
        type: 'text',
      },
      {
        key: 'landing.contactSection.subtitle',
        label: 'Contact section subtitle',
        type: 'text',
        multiline: true,
      },
    ],
  },
  {
    title: 'Contact',
    fields: [
      { key: 'email', label: 'Email', type: 'email' },
      { key: 'phone', label: 'Phone', type: 'tel' },
      { key: 'address', label: 'Address', type: 'text' },
      { key: 'city', label: 'City / region', type: 'text' },
      { key: 'hours', label: 'Business hours', type: 'text' },
    ],
  },
  {
    title: 'Social links',
    fields: [
      {
        key: 'facebookUrl',
        label: 'Facebook URL',
        type: 'text',
        helperText: 'Full profile URL. Icon appears in the footer when set.',
      },
      {
        key: 'twitterUrl',
        label: 'Twitter / X URL',
        type: 'text',
        helperText: 'Full profile URL. Icon appears in the footer when set.',
      },
      {
        key: 'tiktokUrl',
        label: 'TikTok URL',
        type: 'text',
        helperText: 'Full profile URL. Icon appears in the footer when set.',
      },
      {
        key: 'instagramUrl',
        label: 'Instagram URL',
        type: 'text',
        helperText: 'Full profile URL. Icon appears in the footer when set.',
      },
    ],
  },
  {
    title: 'Map',
    fields: [
      { key: 'mapEmbedUrl', label: 'Map embed URL', type: 'text', multiline: true },
      { key: 'directionsUrl', label: 'Directions link', type: 'text' },
    ],
  },
];

export function getStoryPreview(story, maxLength = 220) {
  const plain = stripHtml(story);
  if (!plain) return '';
  if (plain.length <= maxLength) return plain;
  return `${plain.slice(0, maxLength).trim()}…`;
}
