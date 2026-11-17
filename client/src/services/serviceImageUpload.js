import { getStorage, ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { app } from '../config/firebase';
import { getExtension, validateLogoFile } from './logoUpload';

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

  const storage = getStorage(app);
  const ext = getExtension(file);
  const path = `services/${serviceId}/image.${ext}`;
  const storageRef = ref(storage, path);

  await uploadBytes(storageRef, file, {
    contentType: file.type,
    cacheControl: 'public,max-age=31536000',
  });

  return getDownloadURL(storageRef);
}
