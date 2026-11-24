import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import PropTypes from 'prop-types';
import { ThemeProvider } from '@mui/material/styles';
import CssBaseline from '@mui/material/CssBaseline';
import { createAppTheme, syncThemePalette } from '../theme/index';
import { fetchTheme } from '../api/theme';

const ThemeReadyContext = createContext(false);

const AppThemeContext = createContext({
  version: 0,
  refreshTheme: () => {},
});

export function useThemeReady() {
  return useContext(ThemeReadyContext);
}

/** Bumps when the saved palette changes — use as a useMemo dependency for palette-driven styles. */
export function useThemePaletteVersion() {
  return useContext(AppThemeContext).version;
}

/** Call after syncThemePalette so MUI theme and palette-driven UI update immediately. */
export function useRefreshAppTheme() {
  return useContext(AppThemeContext).refreshTheme;
}

export function ThemePaletteProvider({ children }) {
  const [ready, setReady] = useState(false);
  const [themeVersion, setThemeVersion] = useState(0);

  const refreshTheme = useCallback(() => {
    setThemeVersion((v) => v + 1);
  }, []);

  const appThemeContextValue = useMemo(
    () => ({ version: themeVersion, refreshTheme }),
    [themeVersion, refreshTheme],
  );

  useEffect(() => {
    let cancelled = false;

    const loadTheme = async () => {
      try {
        const data = await fetchTheme();
        if (cancelled) return;

        syncThemePalette(data?.palette ?? {});
        setThemeVersion((v) => v + 1);

        // Paint synced palette (MUI theme + CSS variables) before marking ready
        await new Promise((resolve) => {
          requestAnimationFrame(() => requestAnimationFrame(resolve));
        });
      } catch (error) {
        console.warn('Using default palette:', error.message);
        if (!cancelled) {
          syncThemePalette({});
          setThemeVersion((v) => v + 1);
        }
      } finally {
        if (!cancelled) {
          setReady(true);
        }
      }
    };

    loadTheme();

    return () => {
      cancelled = true;
    };
  }, []);

  const muiTheme = useMemo(() => createAppTheme(), [themeVersion]);

  return (
    <ThemeReadyContext.Provider value={ready}>
      <AppThemeContext.Provider value={appThemeContextValue}>
        <ThemeProvider theme={muiTheme}>
          <CssBaseline />
          {children}
        </ThemeProvider>
      </AppThemeContext.Provider>
    </ThemeReadyContext.Provider>
  );
}

ThemePaletteProvider.propTypes = {
  children: PropTypes.node.isRequired,
};
