import { getStorage, ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { app } from '../config/firebase';

const MAX_ATTACHMENT_SIZE_BYTES = 5 * 1024 * 1024;
const ALLOWED_TYPES = [
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
  'application/pdf',
];

export function getAttachmentExtension(file) {
  const fromName = file.name?.split('.').pop()?.toLowerCase();
  if (fromName && ['png', 'jpg', 'jpeg', 'webp', 'pdf'].includes(fromName)) {
    return fromName === 'jpeg' ? 'jpg' : fromName;
  }
  const map = {
    'image/png': 'png',
    'image/jpeg': 'jpg',
    'image/jpg': 'jpg',
    'image/webp': 'webp',
    'application/pdf': 'pdf',
  };
  return map[file.type] || 'bin';
}

export function validateHealthAttachmentFile(file) {
  if (!file) return 'No file selected';
  if (!ALLOWED_TYPES.includes(file.type)) {
    return 'Use PNG, JPG, WebP, or PDF';
  }
  if (file.size > MAX_ATTACHMENT_SIZE_BYTES) {
    return 'Each file must be 5 MB or smaller';
  }
  return null;
}

/**
 * Upload a health-related attachment for a user.
 * @param {File} file
 * @param {string} userId
 * @returns {Promise<{ id: string, name: string, url: string }>}
 */
export async function uploadHealthAttachment(file, userId) {
  if (!userId) {
    throw new Error('User id is required to upload an attachment');
  }

  const validationError = validateHealthAttachmentFile(file);
  if (validationError) {
    throw new Error(validationError);
  }

  const storage = getStorage(app);
  const safeName = String(file.name || 'attachment').replace(/[^\w.\-]+/g, '_');
  const path = `users/${userId}/health-attachments/${Date.now()}_${safeName}`;
  const storageRef = ref(storage, path);

  await uploadBytes(storageRef, file, {
    contentType: file.type,
    cacheControl: 'public,max-age=31536000',
  });

  const url = await getDownloadURL(storageRef);

  return {
    id: `attachment-${Date.now()}`,
    name: file.name,
    url,
  };
}

/**
 * Upload multiple health attachments during signup.
 * @param {File[]} files
 * @param {string} userId
 */
export async function uploadHealthAttachments(files = [], userId) {
  const uploads = [];
  for (let index = 0; index < files.length; index += 1) {
    const file = files[index];
    const uploaded = await uploadHealthAttachment(file, userId);
    uploads.push({
      ...uploaded,
      id: `attachment-${Date.now()}-${index}`,
    });
  }
  return uploads;
}
