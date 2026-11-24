import { getExtension, validateLogoFile } from './logoUpload';
import { uploadPublicFile } from './storageUpload';

/**
 * Upload a slide background image to Firebase Storage.
 * @param {File} file
 * @param {string} [userId]
 * @param {object} [options]
 * @param {string} [options.collection] Storage prefix: hero, sign-in, or sign-up
 * @param {number} [options.slideIndex] 0-based slide index
 * @returns {Promise<string>} public download URL
 */
export async function uploadSlideImage(file, userId = 'default', {
  collection = 'hero',
  slideIndex = 0,
  orientation = 'landscape',
} = {}) {
  const validationError = validateLogoFile(file);
  if (validationError) {
    throw new Error(validationError);
  }

  const orientationPrefix = orientation === 'portrait' ? 'portrait-' : '';
  const path = `company/${userId}/${collection}-${orientationPrefix}slide-${slideIndex + 1}.${getExtension(file)}`;
  return uploadPublicFile(file, path);
}

/** @deprecated Use uploadSlideImage */
export async function uploadHeroSlideImage(file, userId = 'default', slideIndex = 0) {
  return uploadSlideImage(file, userId, { collection: 'hero', slideIndex });
}
