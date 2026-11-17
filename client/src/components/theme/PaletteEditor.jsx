import { useMemo, useState } from 'react';
import PropTypes from 'prop-types';
import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Box,
  MenuItem,
  Slider,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from '@mui/material';
import { ExpandMore } from '@mui/icons-material';
import { useLandingTheme } from '../../hooks/useLandingTheme';
import {
  defaultPalette,
  isPaletteFieldVisible,
  palette,
  paletteFieldGroups,
} from '../../theme/colors';

function isHexColor(value) {
  return /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(value);
}

function expandHex(hex) {
  if (!/^#[0-9a-f]{3}$/i.test(hex)) return hex;
  return `#${hex[1]}${hex[1]}${hex[2]}${hex[2]}${hex[3]}${hex[3]}`;
}

function rgbToHex(r, g, b) {
  return `#${[r, g, b].map((channel) => channel.toString(16).padStart(2, '0')).join('')}`;
}

function hexToRgb(hex) {
  const expanded = expandHex(hex);
  return {
    r: parseInt(expanded.slice(1, 3), 16),
    g: parseInt(expanded.slice(3, 5), 16),
    b: parseInt(expanded.slice(5, 7), 16),
  };
}

export function parseThemeColor(value, fallback = '#000000') {
  const raw = String(value || fallback || '#000000').trim();
  const rgbaMatch = raw.match(/^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)\s*(?:,\s*([\d.]+)\s*)?\)$/i);

  if (rgbaMatch) {
    const r = Math.min(255, Math.max(0, Math.round(Number(rgbaMatch[1]))));
    const g = Math.min(255, Math.max(0, Math.round(Number(rgbaMatch[2]))));
    const b = Math.min(255, Math.max(0, Math.round(Number(rgbaMatch[3]))));
    const a = rgbaMatch[4] !== undefined
      ? Math.min(1, Math.max(0, Number(rgbaMatch[4])))
      : 1;
    return { r, g, b, a, hex: rgbToHex(r, g, b) };
  }

  if (isHexColor(raw)) {
    const hex = expandHex(raw);
    const { r, g, b } = hexToRgb(hex);
    return { r, g, b, a: 1, hex };
  }

  const fallbackHex = expandHex(isHexColor(fallback) ? fallback : '#000000');
  const { r, g, b } = hexToRgb(fallbackHex);
  return { r, g, b, a: 1, hex: fallbackHex };
}

export function formatThemeColor({ r, g, b, a }) {
  if (a < 1) {
    const roundedAlpha = Math.round(a * 1000) / 1000;
    return `rgba(${r}, ${g}, ${b}, ${roundedAlpha})`;
  }
  return rgbToHex(r, g, b);
}

function pickerValue(value, fallback) {
  return parseThemeColor(value, fallback).hex;
}

function ColorRow({ field, value, onChange, disabled, compact = false, error = '' }) {
  const fallback = defaultPalette[field.key];
  const parsed = parseThemeColor(value, fallback);
  const display = value || fallback;
  const pickerHex = parsed.hex;
  const supportsAlpha = Boolean(field.alpha);

  const emitColor = (nextParsed) => {
    onChange(field.key, formatThemeColor(nextParsed));
  };

  const handleHexPick = (hex) => {
    const rgb = hexToRgb(hex);
    emitColor({ ...rgb, a: parsed.a });
  };

  const handleAlphaChange = (_, alpha) => {
    emitColor({ r: parsed.r, g: parsed.g, b: parsed.b, a: alpha });
  };

  const alphaControl = supportsAlpha ? (
    <Stack direction="row" spacing={1} alignItems="center" sx={{ px: compact ? 0 : 1, pb: compact ? 0 : 0.75 }}>
      <Typography variant="caption" color="text.secondary" sx={{ minWidth: 52 }}>
        Opacity
      </Typography>
      <Slider
        size="small"
        min={0}
        max={1}
        step={0.01}
        value={parsed.a}
        onChange={handleAlphaChange}
        disabled={disabled}
        aria-label={`${field.label} opacity`}
        sx={{ flex: 1 }}
      />
      <Typography variant="caption" color="text.secondary" sx={{ minWidth: 36, textAlign: 'right' }}>
        {Math.round(parsed.a * 100)}%
      </Typography>
    </Stack>
  ) : null;

  if (compact) {
    return (
      <Stack
        spacing={0.75}
        sx={{
          py: 0.75,
          px: 1,
          borderRadius: 1,
          border: `1px solid ${error ? palette.error : palette.border}`,
          bgcolor: palette.paper,
          '&:hover': { bgcolor: palette.navHover },
        }}
      >
        <Stack direction="row" alignItems="center" spacing={1}>
          <Tooltip title={display}>
            <Box
              sx={{
                width: 24,
                height: 24,
                flexShrink: 0,
                borderRadius: 1,
                border: `1px solid ${palette.border}`,
                background: display,
              }}
            />
          </Tooltip>
          <Typography variant="caption" fontWeight={600} color="text.secondary" sx={{ flex: 1, minWidth: 0 }}>
            {field.label}
          </Typography>
          <Box
            component="input"
            type="color"
            value={pickerHex}
            onChange={(e) => handleHexPick(e.target.value)}
            disabled={disabled}
            aria-label={`Pick ${field.label}`}
            sx={{
              width: 28,
              height: 28,
              p: 0,
              flexShrink: 0,
              border: `1px solid ${palette.border}`,
              borderRadius: 1,
              cursor: disabled ? 'not-allowed' : 'pointer',
              bgcolor: 'transparent',
            }}
          />
        </Stack>
        <TextField
          fullWidth
          size="small"
          value={value}
          onChange={(e) => onChange(field.key, e.target.value)}
          placeholder={fallback}
          disabled={disabled}
          error={Boolean(error)}
          helperText={error || ' '}
          slotProps={{
            input: { sx: { fontFamily: 'monospace', fontSize: '0.7rem', py: 0.75 } },
            formHelperText: { sx: { mx: 0 } },
          }}
        />
        {alphaControl}
      </Stack>
    );
  }

  return (
    <Box>
      <Stack
        direction="row"
        alignItems="center"
        spacing={1}
        sx={{
          py: 0.75,
          px: 1,
          borderRadius: 1,
          border: `1px solid ${error ? palette.error : palette.border}`,
          bgcolor: palette.paper,
          '&:hover': { bgcolor: palette.navHover },
        }}
      >
        <Tooltip title={display}>
          <Box
            sx={{
              width: 28,
              height: 28,
              flexShrink: 0,
              borderRadius: 1,
              border: `1px solid ${palette.border}`,
              background: display,
            }}
          />
        </Tooltip>

        <Typography variant="body2" sx={{ flex: 1, minWidth: 0, fontWeight: 500 }}>
          {field.label}
        </Typography>

        <TextField
          size="small"
          value={value}
          onChange={(e) => onChange(field.key, e.target.value)}
          placeholder={fallback}
          disabled={disabled}
          error={Boolean(error)}
          helperText={error || ' '}
          sx={{ width: { xs: 96, sm: 110 } }}
          slotProps={{
            input: { sx: { fontFamily: 'monospace', fontSize: '0.75rem' } },
            formHelperText: { sx: { mx: 0, whiteSpace: 'nowrap' } },
          }}
        />

        <Box
          component="input"
          type="color"
          value={pickerHex}
          onChange={(e) => handleHexPick(e.target.value)}
          disabled={disabled}
          aria-label={`Pick ${field.label}`}
          sx={{
            width: 32,
            height: 32,
            p: 0,
            flexShrink: 0,
            border: `1px solid ${palette.border}`,
            borderRadius: 1,
            cursor: disabled ? 'not-allowed' : 'pointer',
            bgcolor: 'transparent',
          }}
        />
      </Stack>
      {alphaControl}
    </Box>
  );
}

ColorRow.propTypes = {
  field: PropTypes.object.isRequired,
  value: PropTypes.string,
  onChange: PropTypes.func.isRequired,
  disabled: PropTypes.bool,
  compact: PropTypes.bool,
  error: PropTypes.string,
};

function GradientRow({ field, value, onChange, disabled, error = '' }) {
  const display = value || defaultPalette[field.key];

  return (
    <Stack
      spacing={0.75}
      sx={{
        py: 1,
        px: 1.25,
        borderRadius: 1,
        border: `1px solid ${error ? palette.error : palette.border}`,
        bgcolor: palette.paper,
      }}
    >
      <Typography variant="body2" fontWeight={500}>
        {field.label}
      </Typography>
      <Box
        sx={{
          height: 28,
          borderRadius: 1,
          border: `1px solid ${palette.border}`,
          background: display,
        }}
      />
      <TextField
        fullWidth
        size="small"
        value={value}
        onChange={(e) => onChange(field.key, e.target.value)}
        placeholder={defaultPalette[field.key]}
        disabled={disabled}
        error={Boolean(error)}
        helperText={error || ' '}
        slotProps={{
          input: { sx: { fontFamily: 'monospace', fontSize: '0.75rem' } },
          formHelperText: { sx: { mx: 0 } },
        }}
      />
    </Stack>
  );
}

GradientRow.propTypes = {
  field: PropTypes.object.isRequired,
  value: PropTypes.string,
  onChange: PropTypes.func.isRequired,
  disabled: PropTypes.bool,
  error: PropTypes.string,
};

function SelectRow({ field, value, onChange, disabled, error = '' }) {
  const options = field.options || [];

  return (
    <Stack
      spacing={0.75}
      sx={{
        py: 1,
        px: 1.25,
        borderRadius: 1,
        border: `1px solid ${error ? palette.error : palette.border}`,
        bgcolor: palette.paper,
      }}
    >
      <Typography variant="body2" fontWeight={500}>
        {field.label}
      </Typography>
      <TextField
        select
        fullWidth
        size="small"
        value={value || defaultPalette[field.key]}
        onChange={(e) => onChange(field.key, e.target.value)}
        disabled={disabled}
        error={Boolean(error)}
        helperText={error || field.helperText || ' '}
        slotProps={{
          formHelperText: { sx: { mx: 0 } },
        }}
      >
        {options.map((option) => (
          <MenuItem key={option.value} value={option.value}>
            {option.label}
          </MenuItem>
        ))}
      </TextField>
    </Stack>
  );
}

SelectRow.propTypes = {
  field: PropTypes.object.isRequired,
  value: PropTypes.string,
  onChange: PropTypes.func.isRequired,
  disabled: PropTypes.bool,
  error: PropTypes.string,
};

function PalettePreviewBar({ draft }) {
  const chips = useMemo(
    () => [
      draft.background,
      draft.backgroundAlt,
      draft.paper,
      draft.ink,
      draft.text,
      draft.success,
      draft.error,
    ],
    [draft],
  );

  return (
    <Stack direction="row" spacing={0.5} sx={{ mb: 2 }}>
      {chips.map((color, index) => (
        <Box
          key={index}
          sx={{
            flex: 1,
            height: 40,
            borderRadius: 1,
            background: color,
            border: `1px solid ${palette.border}`,
          }}
        />
      ))}
    </Stack>
  );
}

PalettePreviewBar.propTypes = {
  draft: PropTypes.object.isRequired,
};

function PaletteEditor({ draft, onChange, disabled = false, compact = false, fieldErrors = {} }) {
  const [expanded, setExpanded] = useState('Surfaces');
  const { colors, themePageAccordion, themePageForm } = useLandingTheme();

  return (
    <Box sx={themePageForm}>
      <PalettePreviewBar draft={draft} />

      {paletteFieldGroups.map((group) => (
        <Accordion
          key={group.title}
          disableGutters
          elevation={0}
          expanded={expanded === group.title}
          onChange={(_, isOpen) => setExpanded(isOpen ? group.title : false)}
          sx={themePageAccordion}
        >
          <AccordionSummary
            expandIcon={<ExpandMore sx={{ color: colors.muted }} />}
            sx={{ minHeight: compact ? 40 : 44, px: 1.5 }}
          >
            <Typography variant="body2" fontWeight={600} sx={{ color: colors.charcoal }}>
              {group.title}
            </Typography>
            <Typography variant="caption" sx={{ ml: 1, color: colors.muted }}>
              ({group.fields.filter((field) => isPaletteFieldVisible(field, draft)).length})
            </Typography>
          </AccordionSummary>
          <AccordionDetails sx={{ p: 0, pt: 0, borderTop: `1px solid ${colors.divider}` }}>
            {group.fields.filter((field) => isPaletteFieldVisible(field, draft)).map((field) => {
              if (field.type === 'color') {
                return (
                  <ColorRow
                    key={field.key}
                    field={field}
                    value={draft[field.key] ?? ''}
                    onChange={onChange}
                    disabled={disabled}
                    compact={compact}
                    error={fieldErrors[field.key] || ''}
                  />
                );
              }

              if (field.type === 'select') {
                return (
                  <SelectRow
                    key={field.key}
                    field={field}
                    value={draft[field.key] ?? ''}
                    onChange={onChange}
                    disabled={disabled}
                    error={fieldErrors[field.key] || ''}
                  />
                );
              }

              return (
                <GradientRow
                  key={field.key}
                  field={field}
                  value={draft[field.key] ?? ''}
                  onChange={onChange}
                  disabled={disabled}
                  error={fieldErrors[field.key] || ''}
                />
              );
            })}
          </AccordionDetails>
        </Accordion>
      ))}
    </Box>
  );
}

PaletteEditor.propTypes = {
  draft: PropTypes.object.isRequired,
  onChange: PropTypes.func.isRequired,
  disabled: PropTypes.bool,
  compact: PropTypes.bool,
  fieldErrors: PropTypes.object,
};

export default PaletteEditor;
