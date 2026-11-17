/**
 * Google Maps JavaScript API
 * Enable Maps JavaScript API in Google Cloud Console.
 */

export const GOOGLE_MAPS_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '';

export const isGoogleMapsConfigured = Boolean(GOOGLE_MAPS_API_KEY);

/** Default map center (Manila) when no address is selected */
export const GOOGLE_MAPS_DEFAULT_CENTER = {
  lat: 14.5995,
  lng: 120.9842,
};

export const GOOGLE_MAPS_DEFAULT_ZOOM = 11;
export const GOOGLE_MAPS_SELECTED_ZOOM = 16;
