import { Facebook, Twitter, Instagram } from '@mui/icons-material';
import TikTokIcon from '../components/icons/TikTokIcon';

export const SOCIAL_LINK_KEYS = [
  'facebookUrl',
  'twitterUrl',
  'tiktokUrl',
  'instagramUrl',
];

const SOCIAL_DEFINITIONS = [
  { key: 'facebookUrl', label: 'Facebook', Icon: Facebook },
  { key: 'twitterUrl', label: 'Twitter', Icon: Twitter },
  { key: 'tiktokUrl', label: 'TikTok', Icon: TikTokIcon },
  { key: 'instagramUrl', label: 'Instagram', Icon: Instagram },
];

/** Social links with a URL — for footer icon buttons. */
export function getCompanySocialLinks(company = {}) {
  return SOCIAL_DEFINITIONS
    .map(({ key, label, Icon }) => ({
      key,
      label,
      Icon,
      url: String(company[key] || '').trim(),
    }))
    .filter((item) => item.url);
}
