import { getStorage, ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { app } from '../config/firebase';
import { getExtension, validateLogoFile } from './logoUpload';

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

  const storage = getStorage(app);
  const ext = getExtension(file);
  const path = `users/${userId}/avatar.${ext}`;
  const storageRef = ref(storage, path);

  await uploadBytes(storageRef, file, {
    contentType: file.type,
    cacheControl: 'public,max-age=31536000',
  });

  return getDownloadURL(storageRef);
}
