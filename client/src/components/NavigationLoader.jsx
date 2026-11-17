import { useState, useEffect, useRef } from 'react';
import { useErrorBoundary } from 'react-error-boundary';
import LoadingScreen from './LoadingScreen';
import { checkServerConnection } from '../config/api';
import { useThemeReady } from '../contexts/ThemePaletteProvider';
import PropTypes from 'prop-types';

const LOADING_MIN_DURATION = 350;
const FADE_OUT_DURATION = 250;

function NavigationLoader({ children }) {
  const themeReady = useThemeReady();
  const { showBoundary } = useErrorBoundary();
  const [phase, setPhase] = useState('visible'); // 'visible' | 'exiting' | 'hidden'
  const cancelledRef = useRef(false);
  const hasCompletedInitialLoadRef = useRef(false);

  useEffect(() => {
    if (!themeReady) {
      setPhase('visible');
      return undefined;
    }

    if (hasCompletedInitialLoadRef.current) {
      setPhase('hidden');
      return undefined;
    }

    setPhase('visible');
    cancelledRef.current = false;
    const start = Date.now();

    const run = async () => {
      let connectionSecured = false;
      try {
        connectionSecured = await checkServerConnection();
      } catch {
        connectionSecured = false;
      }

      if (cancelledRef.current) return;

      if (!connectionSecured) {
        showBoundary(new Error('Unable to connect to server. Please check your connection and try again.'));
        return;
      }

      const elapsed = Date.now() - start;
      const remaining = Math.max(0, LOADING_MIN_DURATION - elapsed);
      await new Promise((r) => setTimeout(r, remaining));

      if (cancelledRef.current) return;

      setPhase('exiting');

      await new Promise((r) => setTimeout(r, FADE_OUT_DURATION));

      if (cancelledRef.current) return;
      hasCompletedInitialLoadRef.current = true;
      setPhase('hidden');
    };

    const timeoutId = setTimeout(() => {
      run();
    }, 0);

    return () => {
      cancelledRef.current = true;
      clearTimeout(timeoutId);
    };
  }, [showBoundary, themeReady]);

  const showLoading = !themeReady || phase === 'visible' || phase === 'exiting';
  const isExiting = phase === 'exiting';

  return (
    <>
      {children}
      {showLoading && <LoadingScreen isExiting={isExiting} />}
    </>
  );
}

NavigationLoader.propTypes = {
  children: PropTypes.node.isRequired,
};

export default NavigationLoader;
