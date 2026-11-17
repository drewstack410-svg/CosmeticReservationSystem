import PropTypes from 'prop-types';
import { Box, Typography } from '@mui/material';
import { alpha } from '@mui/material/styles';
import { palette } from '../../theme/colors';

function formatMoney(amount) {
  const n = Number(amount);
  if (!Number.isFinite(n)) return '—';
  return `₱${n.toLocaleString('en-PH', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`;
}

function DashboardTrendChart({
  points,
  maxValue,
  metric = 'sales',
  chartType = 'bar',
}) {
  const isSales = metric === 'sales';
  const accent = isSales ? palette.primary : palette.secondaryDark;
  const accentLight = isSales ? palette.primaryLight : palette.secondaryLight;
  const safeMax = maxValue > 0 ? maxValue : 1;

  const coords = points.map((point, index) => {
    const x = points.length <= 1
      ? 50
      : (index / (points.length - 1)) * 100;
    const y = 100 - Math.max(point.value > 0 ? 4 : 0, (point.value / safeMax) * 100);
    return { x, y, point };
  });

  const linePath = coords
    .map((coord, index) => `${index === 0 ? 'M' : 'L'} ${coord.x} ${coord.y}`)
    .join(' ');

  const areaPath = coords.length
    ? `${linePath} L ${coords[coords.length - 1].x} 100 L ${coords[0].x} 100 Z`
    : '';

  if (chartType === 'line' || chartType === 'area') {
    return (
      <Box sx={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
        <Box
          sx={{
            flex: 1,
            minHeight: { xs: 220, sm: 280 },
            position: 'relative',
            borderBottom: `1px solid ${palette.border}`,
            px: 0.5,
          }}
        >
          <Box
            component="svg"
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            sx={{ width: '100%', height: '100%', display: 'block' }}
          >
            {chartType === 'area' && areaPath ? (
              <path
                d={areaPath}
                fill={alpha(accent, 0.22)}
                stroke="none"
              />
            ) : null}
            {linePath ? (
              <path
                d={linePath}
                fill="none"
                stroke={accent}
                strokeWidth="1.6"
                vectorEffect="non-scaling-stroke"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            ) : null}
            {coords.map((coord) => (
              <circle
                key={coord.point.key}
                cx={coord.x}
                cy={coord.y}
                r="1.8"
                fill={accentLight}
                stroke={accent}
                strokeWidth="0.6"
                vectorEffect="non-scaling-stroke"
              >
                <title>
                  {isSales
                    ? `${coord.point.label}: ${formatMoney(coord.point.value)} (${coord.point.count})`
                    : `${coord.point.label}: ${coord.point.value} appointment${coord.point.value === 1 ? '' : 's'}`}
                </title>
              </circle>
            ))}
          </Box>

          <Box
            sx={{
              position: 'absolute',
              inset: 0,
              display: 'flex',
              alignItems: 'flex-start',
              justifyContent: 'space-between',
              pointerEvents: 'none',
              px: 0.25,
              pt: 0.25,
            }}
          >
            {points.map((point) => {
              const valueLabel = isSales
                ? (point.value > 0 ? formatMoney(point.value).replace('₱', '') : '')
                : (point.value > 0 ? String(point.value) : '');
              return (
                <Typography
                  key={`${point.key}-value`}
                  sx={{
                    flex: 1,
                    textAlign: 'center',
                    fontSize: { xs: '0.58rem', sm: '0.62rem' },
                    fontWeight: 700,
                    color: 'text.secondary',
                    lineHeight: 1,
                  }}
                >
                  {valueLabel}
                </Typography>
              );
            })}
          </Box>
        </Box>

        <Box sx={{ display: 'flex', gap: { xs: 0.5, sm: 0.75 }, pt: 1 }}>
          {points.map((point) => (
            <Box key={`${point.key}-label`} sx={{ flex: 1, minWidth: 0, textAlign: 'center' }}>
              <Typography sx={{ fontSize: '0.68rem', fontWeight: 700, lineHeight: 1.1 }}>
                {point.label}
              </Typography>
              {point.subLabel ? (
                <Typography color="text.secondary" sx={{ fontSize: '0.62rem' }}>
                  {point.subLabel}
                </Typography>
              ) : null}
            </Box>
          ))}
        </Box>
      </Box>
    );
  }

  return (
    <Box sx={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
      <Box
        sx={{
          flex: 1,
          minHeight: { xs: 220, sm: 280 },
          display: 'flex',
          alignItems: 'flex-end',
          gap: { xs: 0.5, sm: 0.75 },
          px: 0.25,
          pb: 0.25,
          borderBottom: `1px solid ${palette.border}`,
        }}
      >
        {points.map((point) => {
          const heightPct = maxValue > 0
            ? Math.max(point.value > 0 ? 10 : 0, (point.value / maxValue) * 100)
            : 0;
          const valueLabel = isSales
            ? (point.value > 0 ? formatMoney(point.value).replace('₱', '') : '')
            : (point.value > 0 ? String(point.value) : '');
          const tip = isSales
            ? `${point.label}: ${formatMoney(point.value)} (${point.count})`
            : `${point.label}: ${point.value} appointment${point.value === 1 ? '' : 's'}`;

          return (
            <Box
              key={point.key}
              title={tip}
              sx={{
                flex: 1,
                minWidth: 0,
                height: '100%',
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'flex-end',
                alignItems: 'center',
                gap: 0.35,
              }}
            >
              <Typography
                sx={{
                  fontSize: { xs: '0.58rem', sm: '0.62rem' },
                  fontWeight: 700,
                  color: 'text.secondary',
                  lineHeight: 1,
                  minHeight: '0.75rem',
                }}
              >
                {valueLabel}
              </Typography>
              <Box
                sx={{
                  width: '100%',
                  maxWidth: 36,
                  height: `${heightPct}%`,
                  minHeight: point.value > 0 ? 6 : 2,
                  borderRadius: '7px 7px 3px 3px',
                  bgcolor: point.value > 0 ? accent : alpha(palette.ink, 0.08),
                  backgroundImage: point.value > 0
                    ? `linear-gradient(180deg, ${accentLight} 0%, ${accent} 100%)`
                    : 'none',
                  transition: 'height 180ms ease',
                }}
              />
            </Box>
          );
        })}
      </Box>

      <Box sx={{ display: 'flex', gap: { xs: 0.5, sm: 0.75 }, pt: 1 }}>
        {points.map((point) => (
          <Box key={`${point.key}-label`} sx={{ flex: 1, minWidth: 0, textAlign: 'center' }}>
            <Typography sx={{ fontSize: '0.68rem', fontWeight: 700, lineHeight: 1.1 }}>
              {point.label}
            </Typography>
            {point.subLabel ? (
              <Typography color="text.secondary" sx={{ fontSize: '0.62rem' }}>
                {point.subLabel}
              </Typography>
            ) : null}
          </Box>
        ))}
      </Box>
    </Box>
  );
}

DashboardTrendChart.propTypes = {
  points: PropTypes.arrayOf(PropTypes.shape({
    key: PropTypes.string.isRequired,
    label: PropTypes.string,
    subLabel: PropTypes.string,
    value: PropTypes.number,
    count: PropTypes.number,
  })).isRequired,
  maxValue: PropTypes.number.isRequired,
  metric: PropTypes.oneOf(['sales', 'appointments']),
  chartType: PropTypes.oneOf(['bar', 'line', 'area']),
};

export default DashboardTrendChart;
