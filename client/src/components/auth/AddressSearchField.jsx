import { useCallback, useState } from 'react';
import PropTypes from 'prop-types';
import {
  GeoapifyContext,
  GeoapifyGeocoderAutocomplete,
} from '@geoapify/react-geocoder-autocomplete';
import '@geoapify/geocoder-autocomplete/styles/minimal.css';
import {
  Alert,
  Box,
  CircularProgress,
  FormHelperText,
  Typography,
} from '@mui/material';
import {
  GEOAPIFY_API_KEY,
  GEOAPIFY_COUNTRY_CODES,
  isGeoapifyConfigured,
} from '../../config/geoapify';
import { parseGeoapifyPlace } from '../../utils/parseGeoapifyPlace';

function AddressSearchField({
  onAddressSelect,
  disabled = false,
  error = '',
  required = false,
}) {
  const [searching, setSearching] = useState(false);

  const hasError = Boolean(error);
  const isLoading = searching;

  const handlePlaceSelect = useCallback((feature) => {
    setSearching(false);
    const parsed = parseGeoapifyPlace(feature);
    if (parsed) {
      onAddressSelect(parsed);
    }
  }, [onAddressSelect]);

  const handleSuggestionsChange = useCallback(() => {
    setSearching(false);
  }, []);

  const handleUserInput = useCallback((value) => {
    const query = String(value || '').trim();
    setSearching(query.length >= 2);
  }, []);

  if (!isGeoapifyConfigured) {
    return (
      <Alert severity="warning">
        Address search is not configured. Add `VITE_GEOAPIFY_API_KEY` to your `.env` file.
        Get a free key at myprojects.geoapify.com
      </Alert>
    );
  }

  return (
    <Box>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
        {required ? 'Search address' : 'Search for your address'}
        {required && (
          <Typography component="span" color="error.main" sx={{ ml: 0.25 }}>
            *
          </Typography>
        )}
      </Typography>

      <Box
        sx={{
          '& .geoapify-autocomplete-input': {
            width: '100%',
            minHeight: 40,
            px: 1.5,
            py: 1,
            pr: '2.5rem',
            fontSize: '0.875rem',
            fontFamily: 'inherit',
            border: '1px solid',
            borderColor: hasError ? 'error.main' : 'divider',
            borderRadius: 1,
            outline: 'none',
            bgcolor: 'background.paper',
            '&:focus': {
              borderColor: hasError ? 'error.main' : 'primary.main',
              boxShadow: (theme) => `0 0 0 1px ${hasError ? theme.palette.error.main : theme.palette.primary.main}`,
            },
            '&:disabled': {
              opacity: 0.6,
              cursor: 'not-allowed',
            },
          },
          '& .geoapify-autocomplete-items': {
            zIndex: 1500,
            borderRadius: 1,
            mt: 0.5,
            boxShadow: 3,
            maxHeight: 260,
            overflowY: 'auto',
          },
          '& .geoapify-autocomplete-item': {
            fontSize: '0.875rem',
            py: 1,
            px: 1.5,
          },
          '& .geoapify-autocomplete-item:hover, & .geoapify-autocomplete-item.active': {
            bgcolor: 'action.hover',
          },
        }}
      >
        <Box
          sx={{
            position: 'relative',
            opacity: disabled ? 0.6 : 1,
            pointerEvents: disabled ? 'none' : 'auto',
          }}
        >
          <GeoapifyContext apiKey={GEOAPIFY_API_KEY}>
            <GeoapifyGeocoderAutocomplete
              placeholder="Start typing your street, city, or landmark"
              lang="en"
              limit={8}
              debounceDelay={200}
              filterByCountryCode={GEOAPIFY_COUNTRY_CODES}
              placeSelect={handlePlaceSelect}
              suggestionsChange={handleSuggestionsChange}
              onUserInput={handleUserInput}
              skipIcons={false}
              addDetails={false}
            />
          </GeoapifyContext>

          {isLoading && (
            <CircularProgress
              size={18}
              sx={{
                position: 'absolute',
                right: 10,
                top: 11,
                pointerEvents: 'none',
              }}
            />
          )}
        </Box>

        {hasError && (
          <FormHelperText error sx={{ mx: 1.75, mt: 0.5 }}>
            {error}
          </FormHelperText>
        )}
      </Box>
    </Box>
  );
}

AddressSearchField.propTypes = {
  onAddressSelect: PropTypes.func.isRequired,
  disabled: PropTypes.bool,
  error: PropTypes.string,
  required: PropTypes.bool,
};

export default AddressSearchField;
