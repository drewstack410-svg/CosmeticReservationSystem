import { Box, Paper, Skeleton, Stack } from '@mui/material';
import { useLandingTheme } from '../../hooks/useLandingTheme';

const SECTION_COUNT = 4;

function LegalSectionSkeleton() {
  return (
    <Box sx={{ mb: 3 }}>
      <Skeleton variant="text" width="42%" height={28} sx={{ mb: 1.5 }} />
      <Skeleton variant="text" width="100%" height={20} sx={{ mb: 1 }} />
      <Skeleton variant="text" width="96%" height={20} sx={{ mb: 1 }} />
      <Skeleton variant="text" width="88%" height={20} />
    </Box>
  );
}

function LegalDocumentSkeleton() {
  const { colors, legalContentPaper } = useLandingTheme();

  return (
    <Box aria-busy="true" aria-label="Loading legal document">
      <Skeleton
        variant="rounded"
        height={120}
        sx={{
          mb: 3,
          borderRadius: 0,
          bgcolor: colors.blush,
          border: `1px solid ${colors.divider}`,
          borderLeft: `3px solid ${colors.roseGold}`,
        }}
      />

      <Paper elevation={0} sx={legalContentPaper}>
        <Stack spacing={0}>
          {Array.from({ length: SECTION_COUNT }, (_, index) => (
            <LegalSectionSkeleton key={index} />
          ))}
        </Stack>
      </Paper>
    </Box>
  );
}

export default LegalDocumentSkeleton;
