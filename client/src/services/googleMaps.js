import { importLibrary, setOptions } from '@googlemaps/js-api-loader';
import {
  GOOGLE_MAPS_API_KEY,
  isGoogleMapsConfigured,
} from '../config/googleMaps';

let loadPromise = null;

export function loadGoogleMaps() {
  if (!isGoogleMapsConfigured) {
    return Promise.reject(new Error('Google Maps API key is not configured'));
  }

  if (!loadPromise) {
    loadPromise = (async () => {
      setOptions({
        key: GOOGLE_MAPS_API_KEY,
        v: 'weekly',
      });

      await Promise.all([
        importLibrary('maps'),
        importLibrary('marker'),
      ]);

      return window.google;
    })();
  }

  return loadPromise;
}
