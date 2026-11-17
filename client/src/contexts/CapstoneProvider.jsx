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
        const nextLicenseSystemId = String(json.licenseSystemId || '').trim();
        applyServerPublicConfig({
          isCapstone: nextIsCapstone,
          licenseSystemId: nextLicenseSystemId,
        });
        if (!cancelled) {
          setIsCapstone(nextIsCapstone);
          setLicenseSystemId(nextLicenseSystemId);
        }
      } catch {
        applyServerPublicConfig({ isCapstone: false, licenseSystemId: '' });
        if (!cancelled) {
          setIsCapstone(false);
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
    () => ({ isCapstone, licenseSystemId, ready }),
    [isCapstone, licenseSystemId, ready],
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
