import { getExtension, validateLogoFile } from './logoUpload';
import { uploadPublicFile } from './storageUpload';

/**
 * Upload a staff profile photo to Firebase Storage.
 * @param {File} file
 * @param {string} userId
 * @returns {Promise<string>} public download URL
 */
export async function uploadUserPhoto(file, userId) {
  if (!userId) {
    throw new Error('User id is required to upload a photo');
  }

  const validationError = validateLogoFile(file);
  if (validationError) {
    throw new Error(validationError);
  }

  return uploadPublicFile(file, `users/${userId}/avatar.${getExtension(file)}`);
}
