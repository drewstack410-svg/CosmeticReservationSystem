import { Children, useCallback, useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import { Box, IconButton } from '@mui/material';
import { ArrowBackIosNew, ArrowForwardIos } from '@mui/icons-material';
import { gridSpacing } from '../../theme/responsive';

const slideWidthSx = {
  flex: '0 0 auto',
  width: { xs: 280, sm: 300, md: 280, lg: 260 },
  minWidth: 240,
  maxWidth: { xs: 'min(85vw, 320px)', sm: 360 },
  scrollSnapAlign: 'center',
  '& > *': {
    width: '100%',
  },
};

function ServicesCarousel({ children, colors }) {
  const scrollRef = useRef(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const [fitsInView, setFitsInView] = useState(true);
  const [sidePadding, setSidePadding] = useState(0);

  const updateScrollState = useCallback(() => {
    const container = scrollRef.current;
    if (!container) return;

    const slide = container.querySelector('[data-service-slide]');
    const slideWidth = slide?.offsetWidth ?? 0;
    const maxScrollLeft = container.scrollWidth - container.clientWidth;
    const overflow = maxScrollLeft > 4;

    setFitsInView(!overflow);

    if (slideWidth > 100) {
      setSidePadding(Math.max(0, (container.clientWidth - slideWidth) / 2));
    }

    setCanScrollLeft(container.scrollLeft > 4);
    setCanScrollRight(container.scrollLeft < maxScrollLeft - 4);
  }, []);

  useEffect(() => {
    const container = scrollRef.current;
    if (!container) return undefined;

    const runUpdate = () => {
      window.requestAnimationFrame(updateScrollState);
    };

    runUpdate();

    container.addEventListener('scroll', updateScrollState, { passive: true });
    window.addEventListener('resize', runUpdate);

    const resizeObserver = typeof ResizeObserver !== 'undefined'
      ? new ResizeObserver(runUpdate)
      : null;
    resizeObserver?.observe(container);
    container.querySelectorAll('[data-service-slide]').forEach((slide) => {
      resizeObserver?.observe(slide);
    });

    return () => {
      container.removeEventListener('scroll', updateScrollState);
      window.removeEventListener('resize', runUpdate);
      resizeObserver?.disconnect();
    };
  }, [children, updateScrollState]);

  const scrollBySlide = (direction) => {
    const container = scrollRef.current;
    const slide = container?.querySelector('[data-service-slide]');
    if (!container || !slide) return;

    const gap = Number.parseFloat(getComputedStyle(container).gap) || 16;
    container.scrollBy({
      left: direction * (slide.offsetWidth + gap),
      behavior: 'smooth',
    });
  };

  const childCount = Children.count(children);
  const showControls = childCount > 1 && !fitsInView;

  return (
    <Box sx={{ position: 'relative', width: '100%' }}>
      {showControls && canScrollLeft && (
        <IconButton
          aria-label="Previous services"
          onClick={() => scrollBySlide(-1)}
          size="small"
          sx={{
            display: { xs: 'none', sm: 'inline-flex' },
            position: 'absolute',
            left: { sm: -8, md: -20 },
            top: '50%',
            transform: 'translateY(-50%)',
            zIndex: 2,
            bgcolor: colors?.warmWhite || 'rgba(255,255,255,0.95)',
            border: '1px solid',
            borderColor: colors?.divider || 'divider',
            boxShadow: 1,
            width: 40,
            height: 40,
            '&:hover': {
              bgcolor: colors?.blush || 'background.paper',
            },
          }}
        >
          <ArrowBackIosNew sx={{ fontSize: 16 }} />
        </IconButton>
      )}

      {showControls && canScrollRight && (
        <IconButton
          aria-label="Next services"
          onClick={() => scrollBySlide(1)}
          size="small"
          sx={{
            display: { xs: 'none', sm: 'inline-flex' },
            position: 'absolute',
            right: { sm: -8, md: -20 },
            top: '50%',
            transform: 'translateY(-50%)',
            zIndex: 2,
            bgcolor: colors?.warmWhite || 'rgba(255,255,255,0.95)',
            border: '1px solid',
            borderColor: colors?.divider || 'divider',
            boxShadow: 1,
            width: 40,
            height: 40,
            '&:hover': {
              bgcolor: colors?.blush || 'background.paper',
            },
          }}
        >
          <ArrowForwardIos sx={{ fontSize: 16 }} />
        </IconButton>
      )}

      <Box
        ref={scrollRef}
        sx={{
          display: 'flex',
          gap: gridSpacing,
          justifyContent: fitsInView ? 'center' : 'flex-start',
          overflowX: fitsInView ? 'hidden' : 'auto',
          overflowY: 'hidden',
          scrollSnapType: 'x mandatory',
          WebkitOverflowScrolling: 'touch',
          scrollbarWidth: 'none',
          msOverflowStyle: 'none',
          width: '100%',
          pl: fitsInView ? 0 : `${sidePadding}px`,
          pr: fitsInView ? 0 : `${sidePadding}px`,
          py: 0.5,
          '&::-webkit-scrollbar': {
            display: 'none',
          },
        }}
      >
        {Children.map(children, (child, index) => (
          <Box key={child.key ?? index} data-service-slide sx={slideWidthSx}>
            {child}
          </Box>
        ))}
      </Box>
    </Box>
  );
}

ServicesCarousel.propTypes = {
  children: PropTypes.node,
  colors: PropTypes.object,
};

export default ServicesCarousel;
