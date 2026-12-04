import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import PropTypes from 'prop-types';
import { Box, CircularProgress } from '@mui/material';
import { HEALTH_URL } from '../config/api';
import { applyServerPublicConfig } from '../config/serverPublicConfig';

const CapstoneContext = createContext(null);

export function useCapstone() {
  const context = useContext(CapstoneContext);
  if (!context) {
    throw new Error('useCapstone must be used within a CapstoneProvider');
  }
  return context;
}

export function CapstoneProvider({ children }) {
  const [isCapstone, setIsCapstone] = useState(false);
  const [licensingEnabled, setLicensingEnabled] = useState(true);
  const [licenseSystemId, setLicenseSystemId] = useState('');
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      try {
        const res = await fetch(HEALTH_URL, {
          method: 'GET',
          cache: 'no-store',
        });
        const json = await res.json().catch(() => ({}));
        const nextIsCapstone = Boolean(json.isCapstone);
        const nextLicensingEnabled = json.licensingEnabled !== false;
        const nextLicenseSystemId = String(json.licenseSystemId || '').trim();
        applyServerPublicConfig({
          isCapstone: nextIsCapstone,
          licensingEnabled: nextLicensingEnabled,
          licenseSystemId: nextLicenseSystemId,
        });
        if (!cancelled) {
          setIsCapstone(nextIsCapstone);
          setLicensingEnabled(nextLicensingEnabled);
          setLicenseSystemId(nextLicenseSystemId);
        }
      } catch {
        applyServerPublicConfig({
          isCapstone: false,
          licensingEnabled: true,
          licenseSystemId: '',
        });
        if (!cancelled) {
          setIsCapstone(false);
          setLicensingEnabled(true);
          setLicenseSystemId('');
        }
      } finally {
        if (!cancelled) {
          setReady(true);
        }
      }
    };

    load();

    return () => {
      cancelled = true;
    };
  }, []);

  const value = useMemo(
    () => ({ isCapstone, licensingEnabled, licenseSystemId, ready }),
    [isCapstone, licensingEnabled, licenseSystemId, ready],
  );

  if (!ready) {
    return (
      <Box
        sx={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          bgcolor: 'background.default',
        }}
      >
        <CircularProgress />
      </Box>
    );
  }

  return (
    <CapstoneContext.Provider value={value}>
      {children}
    </CapstoneContext.Provider>
  );
}

CapstoneProvider.propTypes = {
  children: PropTypes.node.isRequired,
};
