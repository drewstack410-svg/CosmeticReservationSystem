import { getStorage, ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { app } from '../config/firebase';

const MAX_LOGO_SIZE_BYTES = 2 * 1024 * 1024;
const ALLOWED_TYPES = ['image/png', 'image/jpeg', 'image/jpg', 'image/webp', 'image/svg+xml'];

export function getExtension(file) {
  const fromName = file.name?.split('.').pop()?.toLowerCase();
  if (fromName && ['png', 'jpg', 'jpeg', 'webp', 'svg'].includes(fromName)) {
    return fromName === 'jpeg' ? 'jpg' : fromName;
  }
  const map = {
    'image/png': 'png',
    'image/jpeg': 'jpg',
    'image/jpg': 'jpg',
    'image/webp': 'webp',
    'image/svg+xml': 'svg',
  };
  return map[file.type] || 'png';
}

export function validateLogoFile(file) {
  if (!file) return 'No file selected';
  if (!ALLOWED_TYPES.includes(file.type)) {
    return 'Use PNG, JPG, WebP, or SVG';
  }
  if (file.size > MAX_LOGO_SIZE_BYTES) {
    return 'Logo must be 2 MB or smaller';
  }
  return null;
}

/**
 * Upload company logo to Firebase Storage.
 * @param {File} file
 * @param {string} [userId]
 * @returns {Promise<string>} public download URL
 */
export async function uploadCompanyLogo(file, userId = 'default') {
  const validationError = validateLogoFile(file);
  if (validationError) {
    throw new Error(validationError);
  }

  const storage = getStorage(app);
  const ext = getExtension(file);
  const path = `company/${userId}/logo.${ext}`;
  const storageRef = ref(storage, path);

  await uploadBytes(storageRef, file, {
    contentType: file.type,
    cacheControl: 'public,max-age=31536000',
  });

  return getDownloadURL(storageRef);
}
