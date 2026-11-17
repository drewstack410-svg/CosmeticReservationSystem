import PropTypes from 'prop-types';
import { Box, Stack, Typography } from '@mui/material';
import { palette } from '../../theme/colors';

function polar(cx, cy, radius, angle) {
  const rad = ((angle - 90) * Math.PI) / 180;
  return [cx + radius * Math.cos(rad), cy + radius * Math.sin(rad)];
}

function slicePath(cx, cy, radius, start, end) {
  const [x1, y1] = polar(cx, cy, radius, end);
  const [x2, y2] = polar(cx, cy, radius, start);
  const large = end - start > 180 ? 1 : 0;
  return `M ${cx} ${cy} L ${x1} ${y1} A ${radius} ${radius} 0 ${large} 0 ${x2} ${y2} Z`;
}

export function ShareChart({
  slices,
  donut = false,
  emptyLabel = 'No data for this month',
  percentLabel = '',
  formatValue,
}) {
  const items = (slices || []).filter((slice) => slice.value > 0);
  const total = items.reduce((sum, slice) => sum + slice.value, 0);

  if (!total) {
    return (
      <Typography variant="body2" color="text.secondary" sx={{ py: 3 }}>
        {emptyLabel}
      </Typography>
    );
  }

  const sweeps = items.map((slice) => (slice.value / total) * 360);
  const arcs = items.map((slice, index) => {
    const start = sweeps.slice(0, index).reduce((sum, value) => sum + value, 0);
    return { ...slice, start, end: start + sweeps[index] };
  });
  const legend = arcs.filter((arc) => arc.label);
  const detailFor = (arc) => {
    const exact = typeof formatValue === 'function'
      ? formatValue(arc.value)
      : String(arc.value ?? 0);
    const share = arc.percent == null ? '' : `${arc.percent}%`;
    const parts = [exact, share].filter(Boolean).join(' · ');
    return percentLabel ? `${parts}${percentLabel}` : parts;
  };

  if (!legend.length) {
    return (
      <Typography variant="body2" color="text.secondary" sx={{ py: 3 }}>
        {emptyLabel}
      </Typography>
    );
  }

  return (
    <Stack direction="row" spacing={2} alignItems="center" sx={{ minHeight: 160 }}>
      <Box sx={{ width: 148, height: 148, flexShrink: 0 }}>
        <Box component="svg" viewBox="0 0 120 120" role="img" aria-label="Share chart" sx={{ width: '100%', height: '100%' }}>
          {arcs.length === 1 ? (
            <circle cx="60" cy="60" r="52" fill={arcs[0].color} />
          ) : (
            arcs.map((arc, index) => (
              <path
                key={arc.label || `slice-${index}`}
                d={slicePath(60, 60, 52, arc.start, Math.max(arc.start + 0.2, arc.end - 0.2))}
                fill={arc.color}
              />
            ))
          )}
          {donut ? <circle cx="60" cy="60" r="30" fill={palette.paper || '#fff'} /> : null}
        </Box>
      </Box>
      <Stack spacing={0.75} sx={{ minWidth: 0 }}>
        {legend.map((arc) => (
          <Stack key={arc.label} direction="row" spacing={1} alignItems="flex-start">
            <Box
              sx={{
                width: 10,
                height: 10,
                borderRadius: '50%',
                bgcolor: arc.color,
                mt: 0.45,
                flexShrink: 0,
              }}
            />
            <Typography variant="caption" sx={{ lineHeight: 1.35 }}>
              {arc.label} ({detailFor(arc)})
            </Typography>
          </Stack>
        ))}
      </Stack>
    </Stack>
  );
}

ShareChart.propTypes = {
  slices: PropTypes.arrayOf(PropTypes.shape({
    label: PropTypes.string.isRequired,
    value: PropTypes.number.isRequired,
    percent: PropTypes.number,
    color: PropTypes.string,
  })),
  donut: PropTypes.bool,
  emptyLabel: PropTypes.string,
  percentLabel: PropTypes.string,
  formatValue: PropTypes.func,
};

export function VerticalBars({
  points,
  emptyLabel = 'No paid transactions this month',
  valueSuffix = '',
  formatValue,
}) {
  const items = points || [];
  const max = Math.max(...items.map((point) => point.value), 0);

  if (!max) {
    return (
      <Typography variant="body2" color="text.secondary" sx={{ py: 3 }}>
        {emptyLabel}
      </Typography>
    );
  }

  const labelFor = (point) => {
    if (typeof formatValue === 'function') return formatValue(point.value);
    if (point.percent != null) return `${point.percent}${valueSuffix}`;
    return `${point.value}${valueSuffix}`;
  };

  return (
    <Box
      sx={{
        display: 'flex',
        alignItems: 'flex-end',
        gap: 1.5,
        height: 180,
        pt: 1,
      }}
    >
      {items.map((point) => (
        <Box
          key={point.label}
          sx={{
            flex: 1,
            minWidth: 0,
            height: '100%',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'flex-end',
            alignItems: 'center',
          }}
        >
          <Typography
            variant="caption"
            fontWeight={700}
            sx={{ mb: 0.5, fontSize: '0.65rem', color: 'text.primary', whiteSpace: 'nowrap' }}
          >
            {labelFor(point)}
          </Typography>
          <Box
            title={`${point.label}: ${labelFor(point)}`}
            sx={{
              width: '55%',
              maxWidth: 36,
              height: `${Math.max(6, (point.value / max) * 100)}%`,
              bgcolor: point.color || palette.primary,
              borderRadius: '6px 6px 2px 2px',
            }}
          />
          <Typography
            variant="caption"
            color="text.secondary"
            sx={{ mt: 0.75, fontSize: '0.68rem', textAlign: 'center', lineHeight: 1.2 }}
          >
            {point.label}
          </Typography>
        </Box>
      ))}
    </Box>
  );
}

VerticalBars.propTypes = {
  points: PropTypes.arrayOf(PropTypes.shape({
    label: PropTypes.string.isRequired,
    value: PropTypes.number.isRequired,
    percent: PropTypes.number,
    color: PropTypes.string,
  })),
  emptyLabel: PropTypes.string,
  valueSuffix: PropTypes.string,
  formatValue: PropTypes.func,
};

function formatTrendMoney(amount) {
  const n = Number(amount);
  if (!Number.isFinite(n) || n <= 0) return '₱0';
  if (Math.abs(n) >= 1000000) {
    return `₱${(n / 1000000).toLocaleString('en-PH', { maximumFractionDigits: 1 })}M`;
  }
  if (Math.abs(n) >= 1000) {
    return `₱${(n / 1000).toLocaleString('en-PH', { maximumFractionDigits: 1 })}k`;
  }
  return `₱${n.toLocaleString('en-PH', { maximumFractionDigits: 0 })}`;
}

function formatTrendMoneyFull(amount) {
  const n = Number(amount);
  if (!Number.isFinite(n)) return '₱0';
  return `₱${n.toLocaleString('en-PH', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  })}`;
}

export function TrendBars({ points }) {
  const items = points || [];
  const max = Math.max(...items.map((point) => point.value), 1);

  return (
    <Box sx={{ display: 'flex', alignItems: 'flex-end', gap: 0.5, height: 220, pt: 0.5 }}>
      {items.map((point) => (
        <Box
          key={point.key || point.label}
          title={`${point.label}: ${formatTrendMoneyFull(point.value)}`}
          sx={{
            flex: 1,
            minWidth: 0,
            height: '100%',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'flex-end',
            alignItems: 'center',
          }}
        >
          <Typography
            variant="caption"
            fontWeight={700}
            sx={{
              mb: 0.35,
              fontSize: { xs: '0.52rem', sm: '0.62rem' },
              lineHeight: 1.1,
              textAlign: 'center',
              color: point.value > 0 ? 'text.primary' : 'text.disabled',
              whiteSpace: 'nowrap',
            }}
          >
            {formatTrendMoney(point.value)}
          </Typography>
          <Box
            sx={{
              width: '62%',
              height: point.value > 0 ? `${Math.max(8, (point.value / max) * 100)}%` : 3,
              bgcolor: point.selected ? palette.primary : (palette.primaryLight || '#7dd3fc'),
              opacity: point.value > 0 ? 1 : 0.35,
              borderRadius: '4px 4px 2px 2px',
            }}
          />
          <Typography variant="caption" color="text.secondary" sx={{ mt: 0.75, fontSize: '0.65rem' }}>
            {point.label}
          </Typography>
        </Box>
      ))}
    </Box>
  );
}

TrendBars.propTypes = {
  points: PropTypes.arrayOf(PropTypes.shape({
    key: PropTypes.string,
    label: PropTypes.string.isRequired,
    value: PropTypes.number.isRequired,
    selected: PropTypes.bool,
  })),
};

export function ContributionLine({ points }) {
  const items = points || [];
  const max = Math.max(...items.map((point) => point.value), 1);
  const coords = items.map((point, index) => {
    const x = items.length <= 1 ? 50 : (index / (items.length - 1)) * 100;
    const y = 100 - Math.max(point.value > 0 ? 8 : 2, (point.value / max) * 88);
    return { x, y, point };
  });
  const line = coords
    .map((coord, index) => `${index === 0 ? 'M' : 'L'} ${coord.x} ${coord.y}`)
    .join(' ');

  return (
    <Box>
      <Box sx={{ height: 180, borderBottom: `1px solid ${palette.border}` }}>
        <Box
          component="svg"
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          role="img"
          aria-label="Contribution by service type"
          sx={{ width: '100%', height: '100%', display: 'block' }}
        >
          {line ? (
            <path
              d={line}
              fill="none"
              stroke={palette.primary || '#4c6ef5'}
              strokeWidth="1.8"
              vectorEffect="non-scaling-stroke"
              strokeLinejoin="round"
              strokeLinecap="round"
            />
          ) : null}
          {coords.map((coord) => (
            <circle
              key={coord.point.label}
              cx={coord.x}
              cy={coord.y}
              r="1.6"
              fill={palette.paper || '#fff'}
              stroke={palette.primary || '#4c6ef5'}
              strokeWidth="0.8"
              vectorEffect="non-scaling-stroke"
            />
          ))}
        </Box>
      </Box>
      <Box sx={{ display: 'flex', justifyContent: 'space-between', mt: 0.75 }}>
        {items.map((point) => (
          <Typography key={point.label} variant="caption" color="text.secondary" sx={{ fontSize: '0.68rem' }}>
            {point.label}
          </Typography>
        ))}
      </Box>
    </Box>
  );
}

ContributionLine.propTypes = {
  points: PropTypes.arrayOf(PropTypes.shape({
    label: PropTypes.string.isRequired,
    value: PropTypes.number.isRequired,
  })),
};
