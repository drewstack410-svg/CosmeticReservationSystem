import PropTypes from 'prop-types';
import {
  Box,
  Checkbox,
  Grid,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from '@mui/material';
import { useTheme } from '@mui/material/styles';
import useMediaQuery from '@mui/material/useMediaQuery';
import { palette } from '../../theme/colors';

/**
 * Responsive list: table on desktop, cards on mobile.
 */
function ResponsiveTableCards({
  items,
  getRowKey,
  columns,
  renderCard,
  emptyMessage,
  onItemClick,
  breakpoint = 'md',
  dense = true,
  cardGridSize = { xs: 12 },
  selectedIds = null,
  onToggleSelect,
  onToggleSelectAll,
  renderActions,
  actionsLabel = 'Actions',
}) {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down(breakpoint));
  const selectable = Boolean(selectedIds && onToggleSelect);
  const allSelected = selectable && items.length > 0 && items.every((item) => selectedIds.has(getRowKey(item)));
  const someSelected = selectable && items.some((item) => selectedIds.has(getRowKey(item)));

  if (!items.length) {
    return (
      <Paper
        variant="outlined"
        sx={{
          p: 4,
          textAlign: 'center',
          borderColor: palette.border,
          bgcolor: palette.paper,
          borderRadius: 2,
        }}
      >
        <Typography variant="body2" color="text.secondary">
          {emptyMessage}
        </Typography>
      </Paper>
    );
  }

  if (isMobile) {
    return (
      <Grid container spacing={2}>
        {items.map((item) => {
          const rowKey = getRowKey(item);
          const isSelected = selectable && selectedIds.has(rowKey);

          return (
            <Grid key={rowKey} size={cardGridSize}>
              <Box sx={{ height: '100%', position: 'relative' }}>
                {(selectable || renderActions) && (
                  <Stack
                    direction="row"
                    alignItems="center"
                    justifyContent="space-between"
                    sx={{ mb: 0.75, px: 0.25 }}
                    onClick={(event) => event.stopPropagation()}
                  >
                    {selectable ? (
                      <Checkbox
                        size="small"
                        checked={isSelected}
                        onChange={() => onToggleSelect(item)}
                        onClick={(event) => event.stopPropagation()}
                      />
                    ) : (
                      <Box />
                    )}
                    {renderActions?.(item)}
                  </Stack>
                )}
                <Box
                  onClick={onItemClick ? () => onItemClick(item) : undefined}
                  sx={{
                    height: '100%',
                    cursor: onItemClick ? 'pointer' : undefined,
                  }}
                >
                  {renderCard(item, { selected: isSelected })}
                </Box>
              </Box>
            </Grid>
          );
        })}
      </Grid>
    );
  }

  const clickable = Boolean(onItemClick);

  return (
    <TableContainer
      component={Paper}
      variant="outlined"
      sx={{ borderColor: palette.border, bgcolor: palette.paper, borderRadius: 2 }}
    >
      <Table size={dense ? 'small' : 'medium'}>
        <TableHead>
          <TableRow>
            {selectable && (
              <TableCell padding="checkbox">
                <Checkbox
                  size="small"
                  checked={allSelected}
                  indeterminate={someSelected && !allSelected}
                  onChange={onToggleSelectAll}
                />
              </TableCell>
            )}
            {columns.map((column) => (
              <TableCell
                key={column.id}
                align={column.align}
                width={column.width}
              >
                {column.label}
              </TableCell>
            ))}
            {renderActions && (
              <TableCell align="right" width={120}>
                {actionsLabel}
              </TableCell>
            )}
          </TableRow>
        </TableHead>
        <TableBody>
          {items.map((item) => {
            const rowKey = getRowKey(item);
            const isSelected = selectable && selectedIds.has(rowKey);

            return (
              <TableRow
                key={rowKey}
                hover={clickable}
                selected={isSelected}
                onClick={clickable ? () => onItemClick(item) : undefined}
                sx={clickable ? { cursor: 'pointer' } : undefined}
              >
                {selectable && (
                  <TableCell padding="checkbox" onClick={(event) => event.stopPropagation()}>
                    <Checkbox
                      size="small"
                      checked={isSelected}
                      onChange={() => onToggleSelect(item)}
                    />
                  </TableCell>
                )}
                {columns.map((column) => (
                  <TableCell key={column.id} align={column.align}>
                    {column.render(item)}
                  </TableCell>
                ))}
                {renderActions && (
                  <TableCell align="right" onClick={(event) => event.stopPropagation()}>
                    {renderActions(item)}
                  </TableCell>
                )}
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </TableContainer>
  );
}

ResponsiveTableCards.propTypes = {
  items: PropTypes.arrayOf(PropTypes.object).isRequired,
  getRowKey: PropTypes.func.isRequired,
  columns: PropTypes.arrayOf(
    PropTypes.shape({
      id: PropTypes.string.isRequired,
      label: PropTypes.string.isRequired,
      align: PropTypes.oneOf(['left', 'center', 'right', 'inherit', 'justify']),
      width: PropTypes.oneOfType([PropTypes.number, PropTypes.string]),
      render: PropTypes.func.isRequired,
    }),
  ).isRequired,
  renderCard: PropTypes.func.isRequired,
  emptyMessage: PropTypes.string.isRequired,
  onItemClick: PropTypes.func,
  breakpoint: PropTypes.oneOf(['sm', 'md', 'lg']),
  dense: PropTypes.bool,
  cardGridSize: PropTypes.object,
  selectedIds: PropTypes.instanceOf(Set),
  onToggleSelect: PropTypes.func,
  onToggleSelectAll: PropTypes.func,
  renderActions: PropTypes.func,
  actionsLabel: PropTypes.string,
};

export default ResponsiveTableCards;
