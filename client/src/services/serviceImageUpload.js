import { getExtension, validateLogoFile } from './logoUpload';
import { uploadPublicFile } from './storageUpload';

/**
 * Upload a service image to Firebase Storage.
 * @param {File} file
 * @param {string} serviceId
 * @returns {Promise<string>} public download URL
 */
export async function uploadServiceImage(file, serviceId) {
  if (!serviceId) {
    throw new Error('Service id is required to upload an image');
  }

  const validationError = validateLogoFile(file);
  if (validationError) {
    throw new Error(validationError);
  }

  return uploadPublicFile(file, `services/${serviceId}/image.${getExtension(file)}`);
}
