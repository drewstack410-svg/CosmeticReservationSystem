export const USER_PROFILE_UPDATED_EVENT = 'labamove:user-profile-updated';

export function notifyUserProfileUpdated() {
  globalThis.dispatchEvent?.(new CustomEvent(USER_PROFILE_UPDATED_EVENT));
}
