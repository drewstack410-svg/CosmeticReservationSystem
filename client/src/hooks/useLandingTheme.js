import { useMemo } from 'react';
import { palette } from '../theme/colors';
import { useThemePaletteVersion } from '../contexts/ThemePaletteProvider';
import { buildLandingColors, buildLandingStyles } from '../theme/landing';

export function useLandingTheme() {
  const version = useThemePaletteVersion();

  return useMemo(
    () => buildLandingStyles(buildLandingColors(palette)),
    [version],
  );
}
