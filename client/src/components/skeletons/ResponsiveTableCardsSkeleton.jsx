import PropTypes from 'prop-types';
import {
  Box,
  Grid,
  Paper,
  Skeleton,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
} from '@mui/material';
import { useTheme } from '@mui/material/styles';
import useMediaQuery from '@mui/material/useMediaQuery';
import { palette } from '../../theme/colors';

function ResponsiveTableCardsSkeleton({
  rowCount = 6,
  columnCount = 4,
  breakpoint = 'md',
  cardGridSize = { xs: 12 },
}) {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down(breakpoint));

  if (isMobile) {
    return (
      <Grid container spacing={2}>
        {Array.from({ length: rowCount }, (_, index) => (
          <Grid key={index} size={cardGridSize}>
            <Paper
              variant="outlined"
              sx={{
                p: 2,
                borderColor: palette.border,
                bgcolor: palette.paper,
                borderRadius: 2,
              }}
            >
              <Stack spacing={1.5} alignItems="center">
                <Skeleton variant="circular" width={56} height={56} />
                <Skeleton variant="text" width="70%" />
                <Skeleton variant="text" width="85%" />
                <Skeleton variant="rounded" width={100} height={24} />
              </Stack>
            </Paper>
          </Grid>
        ))}
      </Grid>
    );
  }

  return (
    <TableContainer
      component={Paper}
      variant="outlined"
      sx={{ borderColor: palette.border, bgcolor: palette.paper, borderRadius: 2 }}
    >
      <Table size="small">
        <TableHead>
          <TableRow>
            {Array.from({ length: columnCount }, (_, index) => (
              <TableCell key={index}>
                <Skeleton variant="text" width={80} />
              </TableCell>
            ))}
          </TableRow>
        </TableHead>
        <TableBody>
          {Array.from({ length: rowCount }, (_, rowIndex) => (
            <TableRow key={rowIndex}>
              {Array.from({ length: columnCount }, (__, cellIndex) => (
                <TableCell key={cellIndex}>
                  <Box sx={{ py: 0.5 }}>
                    <Skeleton variant="text" width={cellIndex === 0 ? '75%' : '60%'} />
                  </Box>
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
}

ResponsiveTableCardsSkeleton.propTypes = {
  rowCount: PropTypes.number,
  columnCount: PropTypes.number,
  breakpoint: PropTypes.oneOf(['sm', 'md', 'lg']),
  cardGridSize: PropTypes.object,
};

export default ResponsiveTableCardsSkeleton;
