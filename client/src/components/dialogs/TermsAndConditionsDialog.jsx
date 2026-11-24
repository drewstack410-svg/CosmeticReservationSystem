import { useCallback, useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  IconButton,
  LinearProgress,
  Stack,
  Typography,
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';

function TermsAndConditionsDialog({ open, onClose, terms, onScrollComplete }) {
  const scrollRef = useRef(null);
  const completedRef = useRef(false);
  const [progress, setProgress] = useState(0);

  const published = terms.filter((term) => term.title?.trim() && term.details?.trim());

  const markComplete = useCallback(() => {
    if (completedRef.current) return;
    completedRef.current = true;
    onScrollComplete?.();
  }, [onScrollComplete]);

  const measureProgress = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return 0;

    const { scrollTop, scrollHeight, clientHeight } = el;
    const maxScroll = scrollHeight - clientHeight;

    if (maxScroll <= 1) {
      return 100;
    }

    const atBottom = scrollTop + clientHeight >= scrollHeight - 2;
    const pct = Math.min(100, Math.round((scrollTop / maxScroll) * 100));
    return atBottom ? 100 : pct;
  }, []);

  const handleScroll = useCallback(() => {
    const pct = measureProgress();
    setProgress(pct);
    if (pct >= 100) {
      markComplete();
    }
  }, [measureProgress, markComplete]);

  useEffect(() => {
    if (!open) {
      setProgress(0);
      completedRef.current = false;
      return undefined;
    }

    const frame = requestAnimationFrame(() => {
      const pct = measureProgress();
      setProgress(pct);
      if (pct >= 100) {
        markComplete();
      }
    });

    return () => cancelAnimationFrame(frame);
  }, [open, published.length, measureProgress, markComplete]);

  return (
    <Dialog
      open={open}
      onClose={onClose}
      maxWidth="sm"
      fullWidth
      PaperProps={{ sx: { borderRadius: 2 } }}
    >
      <DialogTitle sx={{ m: 0, p: 2, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <Typography variant="h6" fontWeight={600} component="span">
          Terms &amp; conditions
        </Typography>
        <IconButton aria-label="Close" onClick={onClose} size="small">
          <CloseIcon />
        </IconButton>
      </DialogTitle>

      {published.length > 0 && (
        <Box sx={{ px: 2, pt: 1.5, pb: 0.5 }}>
          <Stack direction="row" spacing={1.5} alignItems="center">
            <LinearProgress
              variant="determinate"
              value={progress}
              sx={{ flex: 1, height: 6, borderRadius: 3 }}
            />
            <Typography variant="caption" color="text.secondary" sx={{ minWidth: 36, textAlign: 'right' }}>
              {progress}%
            </Typography>
          </Stack>
          <Typography variant="caption" color="text.secondary" sx={{ mt: 0.75, display: 'block' }}>
            {progress >= 100
              ? 'You have read all terms — agreement is checked automatically.'
              : 'Scroll to the bottom to read all terms.'}
          </Typography>
        </Box>
      )}

      <DialogContent dividers sx={{ p: 0 }}>
        {published.length === 0 ? (
          <Box sx={{ p: 2 }}>
            <Typography variant="body2" color="text.secondary">
              No terms and conditions have been published yet.
            </Typography>
          </Box>
        ) : (
          <Box
            ref={scrollRef}
            onScroll={handleScroll}
            sx={{
              maxHeight: 360,
              overflowY: 'auto',
              px: 2,
              py: 2,
            }}
          >
            <Stack spacing={2.5}>
              {published.map((term) => (
                <Box key={term.id}>
                  <Typography variant="subtitle1" fontWeight={700} gutterBottom>
                    {term.title}
                  </Typography>
                  <Typography
                    variant="body2"
                    color="text.secondary"
                    sx={{ whiteSpace: 'pre-wrap', lineHeight: 1.65 }}
                  >
                    {term.details}
                  </Typography>
                </Box>
              ))}
            </Stack>
          </Box>
        )}
      </DialogContent>
      <DialogActions sx={{ px: 2, py: 1.5 }}>
        <Button onClick={onClose} variant="contained">
          Close
        </Button>
      </DialogActions>
    </Dialog>
  );
}

TermsAndConditionsDialog.propTypes = {
  open: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  terms: PropTypes.arrayOf(PropTypes.shape({
    id: PropTypes.string.isRequired,
    title: PropTypes.string,
    details: PropTypes.string,
  })).isRequired,
  onScrollComplete: PropTypes.func,
};

export default TermsAndConditionsDialog;
