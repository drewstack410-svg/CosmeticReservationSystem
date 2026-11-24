import { useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import { Alert, Box, CircularProgress, Typography } from '@mui/material';
import LocationOnOutlinedIcon from '@mui/icons-material/LocationOnOutlined';
import {
  GOOGLE_MAPS_DEFAULT_CENTER,
  GOOGLE_MAPS_DEFAULT_ZOOM,
  GOOGLE_MAPS_SELECTED_ZOOM,
  isGoogleMapsConfigured,
} from '../../config/googleMaps';
import { buildAddressPreviewLabel } from '../../utils/addressPreview';
import { loadGoogleMaps } from '../../services/googleMaps';
import { palette } from '../../theme/colors';

function GoogleMapPreview({ address }) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const markerRef = useRef(null);
  const [loading, setLoading] = useState(true);
  const [mapReady, setMapReady] = useState(false);
  const [mapError, setMapError] = useState('');

  const hasCoordinates = address?.latitude != null && address?.longitude != null;
  const label = buildAddressPreviewLabel(address);

  useEffect(() => {
    if (!isGoogleMapsConfigured || !containerRef.current) {
      setLoading(false);
      return undefined;
    }

    let cancelled = false;

    const initMap = async () => {
      try {
        await loadGoogleMaps();
        if (cancelled || !containerRef.current) return;

        const { Map } = await google.maps.importLibrary('maps');
        const { Marker } = await google.maps.importLibrary('marker');

        if (!mapRef.current) {
          mapRef.current = new Map(containerRef.current, {
            center: GOOGLE_MAPS_DEFAULT_CENTER,
            zoom: GOOGLE_MAPS_DEFAULT_ZOOM,
            mapTypeControl: false,
            streetViewControl: false,
            fullscreenControl: false,
          });
        }

        if (!markerRef.current && mapRef.current) {
          markerRef.current = new Marker({
            map: null,
          });
        }

        setMapReady(true);
      } catch (error) {
        if (!cancelled) {
          setMapError(error.message || 'Failed to load Google Maps');
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    initMap();

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!mapReady || !mapRef.current || !markerRef.current) return;

    if (!hasCoordinates) {
      markerRef.current.setMap(null);
      mapRef.current.setCenter(GOOGLE_MAPS_DEFAULT_CENTER);
      mapRef.current.setZoom(GOOGLE_MAPS_DEFAULT_ZOOM);
      return;
    }

    const position = {
      lat: Number(address.latitude),
      lng: Number(address.longitude),
    };

    markerRef.current.setPosition(position);
    markerRef.current.setMap(mapRef.current);
    mapRef.current.setCenter(position);
    mapRef.current.setZoom(GOOGLE_MAPS_SELECTED_ZOOM);
  }, [address, hasCoordinates, mapReady]);

  if (!isGoogleMapsConfigured) {
    return (
      <Alert severity="warning" sx={{ height: '100%' }}>
        Add `VITE_GOOGLE_MAPS_API_KEY` to show the map preview.
      </Alert>
    );
  }

  if (mapError) {
    return (
      <Alert severity="error" sx={{ height: '100%' }}>
        {mapError}
      </Alert>
    );
  }

  return (
    <Box
      sx={{
        height: '100%',
        minHeight: 280,
        display: 'flex',
        flexDirection: 'column',
        borderRadius: 1.5,
        border: '1px solid',
        borderColor: hasCoordinates ? 'primary.main' : palette.border,
        overflow: 'hidden',
        bgcolor: palette.paper,
      }}
    >
      <Box sx={{ position: 'relative', flex: 1, minHeight: 0 }}>
        {loading && (
          <Box
            sx={{
              position: 'absolute',
              inset: 0,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              bgcolor: palette.backgroundAlt,
              zIndex: 1,
            }}
          >
            <CircularProgress size={28} />
          </Box>
        )}

        {!hasCoordinates && !loading && (
          <Box
            sx={{
              position: 'absolute',
              inset: 0,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexDirection: 'column',
              gap: 0.75,
              px: 2,
              zIndex: 1,
              pointerEvents: 'none',
              color: 'text.secondary',
              bgcolor: 'rgba(255,255,255,0.55)',
            }}
          >
            <LocationOnOutlinedIcon />
            <Typography variant="caption" textAlign="center">
              Select an address to view it on the map
            </Typography>
          </Box>
        )}

        <Box ref={containerRef} sx={{ width: '100%', height: '100%', minHeight: 200 }} />
      </Box>

      <Box sx={{ p: 1.25, borderTop: '1px solid', borderColor: palette.border }}>
        <Typography variant="caption" color="text.secondary" display="block" sx={{ mb: 0.25 }}>
          Selected address
        </Typography>
        <Typography
          variant="body2"
          fontWeight={hasCoordinates ? 500 : 400}
          color={hasCoordinates ? 'text.primary' : 'text.secondary'}
          sx={{
            display: '-webkit-box',
            WebkitLineClamp: 2,
            WebkitBoxOrient: 'vertical',
            overflow: 'hidden',
          }}
        >
          {label || 'No address selected yet'}
        </Typography>
      </Box>
    </Box>
  );
}

GoogleMapPreview.propTypes = {
  address: PropTypes.shape({
    latitude: PropTypes.number,
    longitude: PropTypes.number,
    formattedAddress: PropTypes.string,
    streetName: PropTypes.string,
    building: PropTypes.string,
    houseNo: PropTypes.string,
  }),
};

export default GoogleMapPreview;
