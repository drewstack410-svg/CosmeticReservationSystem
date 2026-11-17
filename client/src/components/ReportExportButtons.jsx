import PropTypes from 'prop-types';
import { Button, Stack } from '@mui/material';
import TableChartOutlinedIcon from '@mui/icons-material/TableChartOutlined';
import PictureAsPdfOutlinedIcon from '@mui/icons-material/PictureAsPdfOutlined';

const excelSx = {
  bgcolor: '#2e7d32',
  color: '#fff',
  borderColor: '#2e7d32',
  '&:hover': {
    bgcolor: '#1b5e20',
    borderColor: '#1b5e20',
  },
  '&.Mui-disabled': {
    bgcolor: 'rgba(46, 125, 50, 0.4)',
    color: '#fff',
    borderColor: 'transparent',
  },
};

const pdfSx = {
  bgcolor: '#c62828',
  color: '#fff',
  borderColor: '#c62828',
  '&:hover': {
    bgcolor: '#b71c1c',
    borderColor: '#b71c1c',
  },
  '&.Mui-disabled': {
    bgcolor: 'rgba(198, 40, 40, 0.4)',
    color: '#fff',
    borderColor: 'transparent',
  },
};

function ReportExportButtons({
  onExportExcel,
  onExportPdf,
  disabled,
  size = 'small',
  excelLabel = 'Export Excel',
  pdfLabel = 'Export PDF',
  fullWidth = false,
}) {
  return (
    <Stack
      direction="row"
      spacing={1}
      flexWrap="wrap"
      useFlexGap
      sx={{ width: fullWidth ? '100%' : 'auto' }}
    >
      <Button
        variant="contained"
        size={size}
        startIcon={<TableChartOutlinedIcon />}
        onClick={onExportExcel}
        disabled={disabled}
        sx={{
          ...excelSx,
          ...(fullWidth ? { flex: 1, minWidth: 0 } : null),
        }}
      >
        {excelLabel}
      </Button>
      <Button
        variant="contained"
        size={size}
        startIcon={<PictureAsPdfOutlinedIcon />}
        onClick={onExportPdf}
        disabled={disabled}
        sx={{
          ...pdfSx,
          ...(fullWidth ? { flex: 1, minWidth: 0 } : null),
        }}
      >
        {pdfLabel}
      </Button>
    </Stack>
  );
}

ReportExportButtons.propTypes = {
  onExportExcel: PropTypes.func.isRequired,
  onExportPdf: PropTypes.func.isRequired,
  disabled: PropTypes.bool,
  size: PropTypes.oneOf(['small', 'medium', 'large']),
  excelLabel: PropTypes.string,
  pdfLabel: PropTypes.string,
  fullWidth: PropTypes.bool,
};

export default ReportExportButtons;
