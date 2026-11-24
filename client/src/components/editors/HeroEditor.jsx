import { useCallback, useEffect, useState } from 'react';
import PropTypes from 'prop-types';
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Box,
  IconButton,
  Paper,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import { Add, Close, ExpandMore } from '@mui/icons-material';
import { useAuth } from '../../contexts/AuthContext';
import HeroSlider from '../sliders/HeroSlider';
import { uploadSlideImage } from '../../services/heroImageUpload';
import LogoUploadDropzone from '../uploads/LogoUploadDropzone';
import AuthPagePreview from '../previews/AuthPagePreview';
import {
  HERO_MAX_SLIDES,
  HERO_MIN_SLIDES,
  HERO_PORTRAIT_PLACEHOLDER_LABEL,
  addAuthSlide,
  addHeroSlide,
  normalizeAuthAds,
  normalizeHero,
  removeAuthSlide,
  removeHeroSlide,
  updateAuthAdsImage,
  updateHeroCopy,
  updateHeroImage,
  updateHeroPortraitImage,
} from '../../theme/hero';
import { AUTH_MAX_POSTERS, AUTH_POSTER_CARD_WIDTH } from '../../theme/authLayout';
import { useLandingTheme } from '../../hooks/useLandingTheme';

const HERO_SLIDE_SLOT_HEIGHT = 68;
const HERO_PORTRAIT_SLOT_WIDTH = 38;
const HERO_SLIDE_CARD_WIDTH = 188;
const HERO_PREVIEW_HEIGHT = 200;
const HERO_PORTRAIT_PREVIEW_WIDTH = Math.round(HERO_PREVIEW_HEIGHT * (9 / 16));

function HeroEditor({
  hero,
  onChange,
  disabled = false,
  uploadCollection = 'hero',
  previewHeight,
  imagesOnly = false,
  fieldErrors = {},
}) {
  const { currentUser } = useAuth();
  const { colors, themePageAccordion, themePagePanel } = useLandingTheme();
  const current = imagesOnly ? normalizeAuthAds(hero) : normalizeHero(hero);
  const canAdd = imagesOnly
    ? current.images.length < AUTH_MAX_POSTERS
    : current.images.length < HERO_MAX_SLIDES;
  const canRemove = current.images.length > HERO_MIN_SLIDES;
  const [previewSlideIndex, setPreviewSlideIndex] = useState(0);

  useEffect(() => {
    setPreviewSlideIndex((index) => {
      if (current.images.length === 0) return 0;
      return index % current.images.length;
    });
  }, [current.images.length]);

  const handleImageUpload = useCallback(
    (slideIndex, orientation = 'landscape') => (file) => uploadSlideImage(file, currentUser?.uid || 'default', {
      collection: uploadCollection,
      slideIndex,
      orientation,
    }),
    [currentUser?.uid, uploadCollection],
  );

  const handleAddSlide = () => {
    onChange(imagesOnly ? addAuthSlide(hero) : addHeroSlide(hero));
  };

  const handleRemoveSlide = (index) => {
    onChange(imagesOnly ? removeAuthSlide(hero, index) : removeHeroSlide(hero, index));
  };

  const handleImageChange = (index, url) => {
    onChange(imagesOnly ? updateAuthAdsImage(hero, index, url) : updateHeroImage(hero, index, url));
  };

  const handlePortraitImageChange = (index, url) => {
    onChange(updateHeroPortraitImage(hero, index, url));
  };

  const renderHeroSlideCard = (image, index) => (
    <Paper
      key={`hero-slide-${index}`}
      variant="outlined"
      elevation={0}
      sx={{
        ...themePagePanel,
        flex: `0 0 ${HERO_SLIDE_CARD_WIDTH}px`,
        width: HERO_SLIDE_CARD_WIDTH,
        p: 1,
        bgcolor: colors.cream,
      }}
    >
      <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 0.75 }}>
        <Typography variant="caption" fontWeight={700} color="text.secondary">
          Slide {index + 1}
        </Typography>
        {canRemove && (
          <Tooltip title="Remove slide">
            <IconButton
              size="small"
              disabled={disabled}
              onClick={() => handleRemoveSlide(index)}
              color="error"
              sx={{ width: 22, height: 22 }}
            >
              <Close sx={{ fontSize: 13 }} />
            </IconButton>
          </Tooltip>
        )}
      </Stack>

      <Box sx={{ display: 'flex', gap: 0.75, height: HERO_SLIDE_SLOT_HEIGHT }}>
        <Box sx={{ flex: 1, minWidth: 0, height: '100%', containerType: 'size' }}>
          <LogoUploadDropzone
            banner
            compact
            fillContainer
            value={image}
            onChange={(url) => handleImageChange(index, url)}
            onUpload={handleImageUpload(index, 'landscape')}
            disabled={disabled}
          />
        </Box>
        <Box sx={{ width: HERO_PORTRAIT_SLOT_WIDTH, height: '100%', flexShrink: 0, containerType: 'size' }}>
          <LogoUploadDropzone
            banner
            compact
            fillContainer
            narrowSlot
            placeholderLabel={HERO_PORTRAIT_PLACEHOLDER_LABEL}
            value={current.portraitImages?.[index] || ''}
            onChange={(url) => handlePortraitImageChange(index, url)}
            onUpload={handleImageUpload(index, 'portrait')}
            disabled={disabled}
          />
        </Box>
      </Box>
    </Paper>
  );

  const renderPosterCard = (image, index) => (
    <Box
      key={`hero-slide-${index}`}
      sx={{
        position: 'relative',
        flex: `0 0 ${AUTH_POSTER_CARD_WIDTH}`,
        width: AUTH_POSTER_CARD_WIDTH,
        maxWidth: 'none',
        minWidth: 96,
        height: '100%',
      }}
    >
      <LogoUploadDropzone
        banner
        compact
        fillContainer
        value={image}
        onChange={(url) => handleImageChange(index, url)}
        onUpload={handleImageUpload(index)}
        disabled={disabled}
      />
      <Typography
        variant="caption"
        sx={{
          position: 'absolute',
          bottom: 6,
          left: 6,
          px: 0.75,
          py: 0.1,
          borderRadius: 0.75,
          bgcolor: 'rgba(0,0,0,0.55)',
          color: '#fff',
          fontWeight: 600,
          lineHeight: 1.4,
          pointerEvents: 'none',
        }}
      >
        {index + 1}
      </Typography>
      {canRemove && (
        <Tooltip title="Remove slide">
          <IconButton
            size="small"
            disabled={disabled}
            onClick={() => handleRemoveSlide(index)}
            sx={{
              position: 'absolute',
              top: 4,
              right: 4,
              bgcolor: 'background.paper',
              boxShadow: 1,
              width: 24,
              height: 24,
              '&:hover': { bgcolor: 'error.light', color: 'error.contrastText' },
            }}
          >
            <Close sx={{ fontSize: 14 }} />
          </IconButton>
        </Tooltip>
      )}
    </Box>
  );

  const slideUploads = (
    <Box>
      <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 1 }}>
        <Typography variant="caption" fontWeight={600} color="text.secondary">
          {`${current.images.length} slide${current.images.length === 1 ? '' : 's'}`}
        </Typography>
        <Tooltip title={canAdd ? 'Add slide' : `Maximum ${imagesOnly ? AUTH_MAX_POSTERS : HERO_MAX_SLIDES} slides`}>
          <span>
            <IconButton
              size="small"
              disabled={disabled || !canAdd}
              onClick={handleAddSlide}
            >
              <Add fontSize="small" />
            </IconButton>
          </span>
        </Tooltip>
      </Stack>

      <Box
        sx={{
          display: 'flex',
          flexDirection: 'row',
          flexWrap: 'nowrap',
          gap: 1.25,
          alignItems: 'stretch',
          overflowX: 'auto',
          overflowY: 'hidden',
          WebkitOverflowScrolling: 'touch',
          pb: 0.5,
          scrollbarWidth: 'thin',
          '&::-webkit-scrollbar': { height: 6 },
          '&::-webkit-scrollbar-thumb': {
            bgcolor: 'action.disabled',
            borderRadius: 3,
          },
        }}
      >
        {current.images.map((image, index) => renderHeroSlideCard(image, index))}
      </Box>

      <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1 }}>
        Wide slot: landscape banner · Narrow slot: portrait (mobile)
      </Typography>
    </Box>
  );

  const previewPanel = (
    <Box>
      <Stack direction="row" spacing={1.5} alignItems="stretch">
        <Box sx={{ flex: 1, minWidth: 0, containerType: 'inline-size' }}>
          <Typography variant="caption" fontWeight={600} color="text.secondary" sx={{ display: 'block', mb: 0.75 }}>
            Banner preview
          </Typography>
          <Box
            sx={{
              borderRadius: 1.5,
              overflow: 'hidden',
              border: '1px solid',
              borderColor: 'divider',
            }}
          >
            <HeroSlider
              hero={current}
              preview
              previewOrientation="landscape"
              previewHeight={previewHeight ?? HERO_PREVIEW_HEIGHT}
              activeIndex={previewSlideIndex}
              onActiveIndexChange={setPreviewSlideIndex}
            />
          </Box>
        </Box>

        <Box sx={{ width: HERO_PORTRAIT_PREVIEW_WIDTH, flexShrink: 0, containerType: 'inline-size' }}>
          <Typography variant="caption" fontWeight={600} color="text.secondary" sx={{ display: 'block', mb: 0.75 }}>
            Portrait preview
          </Typography>
          <Box
            sx={{
              borderRadius: 1.5,
              overflow: 'hidden',
              border: '1px solid',
              borderColor: 'divider',
              height: previewHeight ?? HERO_PREVIEW_HEIGHT,
            }}
          >
            <HeroSlider
              hero={current}
              preview
              previewOrientation="portrait"
              previewHeight={previewHeight ?? HERO_PREVIEW_HEIGHT}
              activeIndex={previewSlideIndex}
              onActiveIndexChange={setPreviewSlideIndex}
              showControls={false}
            />
          </Box>
        </Box>
      </Stack>
    </Box>
  );

  if (imagesOnly) {
    const postersHeader = (
      <Stack direction="row" alignItems="center" justifyContent="space-between" sx={{ mb: 1 }}>
        <Typography variant="caption" fontWeight={600} color="text.secondary">
          Posters
        </Typography>
        <Tooltip title={canAdd ? 'Add slide' : `Maximum ${imagesOnly ? AUTH_MAX_POSTERS : HERO_MAX_SLIDES} slides`}>
          <span>
            <IconButton
              size="small"
              disabled={disabled || !canAdd}
              onClick={handleAddSlide}
            >
              <Add fontSize="small" />
            </IconButton>
          </span>
        </Tooltip>
      </Stack>
    );

    const postersRow = (
      <Box
        sx={{
          display: 'flex',
          flexDirection: 'row',
          flexWrap: 'nowrap',
          gap: 1.5,
          alignItems: 'stretch',
          height: '100%',
          width: '100%',
          minWidth: 0,
          overflowX: 'auto',
          overflowY: 'hidden',
          WebkitOverflowScrolling: 'touch',
          pb: 0.5,
          scrollbarWidth: 'thin',
          '&::-webkit-scrollbar': { height: 6 },
          '&::-webkit-scrollbar-thumb': {
            bgcolor: 'action.disabled',
            borderRadius: 3,
          },
        }}
      >
        {current.images.map((image, index) => renderPosterCard(image, index))}
      </Box>
    );

    return (
      <Box
        sx={{
          display: 'grid',
          gridTemplateColumns: { xs: '1fr', md: '5fr 7fr' },
          gap: 2,
          alignItems: 'stretch',
          '& > *': { minWidth: 0 },
        }}
      >
        <Box>{postersHeader}</Box>
        <Box>
          <Typography
            variant="caption"
            fontWeight={600}
            color="text.secondary"
            sx={{ display: 'block', mb: 1 }}
          >
            Preview
          </Typography>
        </Box>
        <Box
          sx={{
            display: 'flex',
            minHeight: 0,
            minWidth: 0,
            width: '100%',
            overflow: 'hidden',
          }}
        >
          {postersRow}
        </Box>
        <Box sx={{ display: 'flex', minHeight: 0, height: '100%' }}>
          <AuthPagePreview authAds={current} />
        </Box>
      </Box>
    );
  }

  return (
    <Stack spacing={2}>
      {previewPanel}

      {slideUploads}

      {!imagesOnly && (
      <Accordion
        disableGutters
        elevation={0}
        sx={themePageAccordion}
      >
        <AccordionSummary
          expandIcon={<ExpandMore sx={{ color: colors.muted }} />}
          sx={{ minHeight: 40, '& .MuiAccordionSummary-content': { my: 0.75 } }}
        >
          <Typography variant="caption" fontWeight={600} sx={{ color: colors.charcoal }}>
            Slide 1 copy
          </Typography>
        </AccordionSummary>
        <AccordionDetails sx={{ pt: 0 }}>
          <Stack spacing={1}>
            <TextField
              fullWidth
              size="small"
              label="Headline"
              value={current.title ?? ''}
              onChange={(e) => onChange(updateHeroCopy(hero, { title: e.target.value }))}
              disabled={disabled}
              error={Boolean(fieldErrors.heroTitle)}
              helperText={fieldErrors.heroTitle || ' '}
            />
            <TextField
              fullWidth
              size="small"
              label="Description"
              value={current.description ?? ''}
              onChange={(e) => onChange(updateHeroCopy(hero, { description: e.target.value }))}
              multiline
              minRows={2}
              disabled={disabled}
              error={Boolean(fieldErrors.heroDescription)}
              helperText={fieldErrors.heroDescription || ' '}
            />
          </Stack>
        </AccordionDetails>
      </Accordion>
      )}
    </Stack>
  );
}

HeroEditor.propTypes = {
  hero: PropTypes.object,
  onChange: PropTypes.func.isRequired,
  disabled: PropTypes.bool,
  uploadCollection: PropTypes.oneOf(['hero', 'auth', 'sign-in', 'sign-up']),
  previewHeight: PropTypes.number,
  imagesOnly: PropTypes.bool,
  fieldErrors: PropTypes.object,
};

export default HeroEditor;
