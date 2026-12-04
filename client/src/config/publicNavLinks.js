import { hasDownloadPage, isDownloadAppEnabled } from '../api/license';

export const basePublicNavLinks = [
  { label: 'Services', path: '/#services', sectionId: 'services' },
  { label: 'About Us', path: '/#about', sectionId: 'about' },
  { label: 'Contact Us', path: '/#contact', sectionId: 'contact' },
];

export const downloadPublicNavLink = { label: 'Download', path: '/download' };

export function getPublicNavLinks(
  licenseProfile,
  { licenseLoading = false, isCapstone = false, licensingEnabled = true } = {},
) {
  if (isCapstone || !licensingEnabled) {
    return [...basePublicNavLinks, downloadPublicNavLink];
  }

  if (
    licenseLoading
    || !hasDownloadPage(licenseProfile)
    || !isDownloadAppEnabled(licenseProfile)
  ) {
    return basePublicNavLinks;
  }

  return [...basePublicNavLinks, downloadPublicNavLink];
}
