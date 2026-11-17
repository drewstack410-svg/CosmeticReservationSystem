/**
 * Geoapify Geocoder Autocomplete
 * @see https://www.geoapify.com/geocoding-api/
 * Free tier: https://myprojects.geoapify.com/
 */

export const GEOAPIFY_API_KEY = import.meta.env.VITE_GEOAPIFY_API_KEY || '';

export const isGeoapifyConfigured = Boolean(GEOAPIFY_API_KEY);

/** ISO 3166-1 alpha-2 codes, e.g. ["ph"] */
export const GEOAPIFY_COUNTRY_CODES = (import.meta.env.VITE_GEOAPIFY_COUNTRY_CODES || 'ph')
  .split(',')
  .map((code) => code.trim().toLowerCase())
  .filter(Boolean);
