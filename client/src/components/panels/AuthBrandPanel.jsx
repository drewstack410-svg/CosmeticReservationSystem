import PropTypes from 'prop-types';
import { Box } from '@mui/material';
import HeroSlider from '../sliders/HeroSlider';
import { useLandingTheme } from '../../hooks/useLandingTheme';
import { normalizeAuthAds } from '../../theme/hero';

function AuthBrandPanel({ ads, legacyProfile = null }) {
  const { colors } = useLandingTheme();
  const normalized = normalizeAuthAds(ads, legacyProfile);
  const hasAdSlides = normalized.images.some((image) => Boolean(image?.trim()));

  return (
    <Box
      sx={{
        height: '100%',
        width: '100%',
        position: 'relative',
        overflow: 'hidden',
        background: colors.ink,
        color: colors.onInk,
      }}
    >
      {hasAdSlides ? (
        <Box sx={{ position: 'absolute', inset: 0 }}>
          <HeroSlider hero={normalized} mode="background" autoSlide />
        </Box>
      ) : (
        <Box
          sx={{
            position: 'absolute',
            inset: 0,
            bgcolor: colors.inkSoft,
            pointerEvents: 'none',
          }}
        />
      )}
    </Box>
  );
}

AuthBrandPanel.propTypes = {
  ads: PropTypes.object,
  legacyProfile: PropTypes.object,
};

export default AuthBrandPanel;
