import { getStorage, ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { app } from '../config/firebase';

export async function uploadPublicFile(file, path) {
  const storageRef = ref(getStorage(app), path);
  await uploadBytes(storageRef, file, {
    contentType: file.type,
    cacheControl: 'public,max-age=31536000',
  });
  return getDownloadURL(storageRef);
}
