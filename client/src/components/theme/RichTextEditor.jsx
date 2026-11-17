import { useCallback, useEffect, useRef } from 'react';
import PropTypes from 'prop-types';
import {
  Box,
  Divider,
  FormHelperText,
  IconButton,
  InputLabel,
  Stack,
  Tooltip,
} from '@mui/material';
import {
  FormatBold,
  FormatClear,
  FormatItalic,
  FormatListBulleted,
  FormatListNumbered,
  FormatUnderlined,
  Link as LinkIcon,
} from '@mui/icons-material';
import { palette } from '../../theme/colors';
import { plainTextToHtml, sanitizeRichHtml } from '../../utils/richText';

function RichTextEditor({
  label,
  value,
  onChange,
  helperText,
  error = false,
  disabled = false,
  minHeight = 160,
  maxHeight = 280,
}) {
  const editorRef = useRef(null);
  const lastEmittedValue = useRef(value ?? '');

  const syncEditorHtml = useCallback((nextValue) => {
    if (!editorRef.current) return;
    const html = plainTextToHtml(nextValue || '');
    if (editorRef.current.innerHTML !== html) {
      editorRef.current.innerHTML = html;
    }
  }, []);

  useEffect(() => {
    if (value === lastEmittedValue.current && editorRef.current?.innerHTML) {
      return;
    }
    lastEmittedValue.current = value ?? '';
    syncEditorHtml(value);
  }, [value, syncEditorHtml]);

  const exec = (command, commandValue) => {
    if (disabled) return;
    editorRef.current?.focus();
    document.execCommand(command, false, commandValue);
    const html = sanitizeRichHtml(editorRef.current?.innerHTML ?? '');
    lastEmittedValue.current = html;
    onChange(html);
  };

  const handleLink = () => {
    if (disabled) return;
    const url = window.prompt('Enter link URL (https://…)');
    if (!url?.trim()) return;
    exec('createLink', url.trim());
  };

  const handleInput = () => {
    const html = sanitizeRichHtml(editorRef.current?.innerHTML ?? '');
    lastEmittedValue.current = html;
    onChange(html);
  };

  const toolbarButtons = [
    { label: 'Bold', icon: <FormatBold fontSize="small" />, action: () => exec('bold') },
    { label: 'Italic', icon: <FormatItalic fontSize="small" />, action: () => exec('italic') },
    { label: 'Underline', icon: <FormatUnderlined fontSize="small" />, action: () => exec('underline') },
    { label: 'Bullet list', icon: <FormatListBulleted fontSize="small" />, action: () => exec('insertUnorderedList') },
    { label: 'Numbered list', icon: <FormatListNumbered fontSize="small" />, action: () => exec('insertOrderedList') },
    { label: 'Link', icon: <LinkIcon fontSize="small" />, action: handleLink },
    { label: 'Clear formatting', icon: <FormatClear fontSize="small" />, action: () => exec('removeFormat') },
  ];

  return (
    <Box>
      {label && (
        <InputLabel shrink sx={{ position: 'static', transform: 'none', mb: 0.75, fontWeight: 600 }}>
          {label}
        </InputLabel>
      )}

      <Box
        sx={{
          border: `1px solid ${error ? palette.error : palette.border}`,
          borderRadius: 1,
          bgcolor: disabled ? 'action.hover' : palette.paper,
          opacity: disabled ? 0.7 : 1,
          overflow: 'hidden',
        }}
      >
        <Stack
          direction="row"
          spacing={0.25}
          sx={{
            px: 0.5,
            py: 0.25,
            flexWrap: 'wrap',
            bgcolor: palette.backgroundAlt,
            borderBottom: `1px solid ${palette.border}`,
          }}
        >
          {toolbarButtons.map((button, index) => (
            <Box key={button.label} sx={{ display: 'flex', alignItems: 'center' }}>
              <Tooltip title={button.label}>
                <span>
                  <IconButton
                    size="small"
                    disabled={disabled}
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={button.action}
                    aria-label={button.label}
                  >
                    {button.icon}
                  </IconButton>
                </span>
              </Tooltip>
              {index === 2 && (
                <Divider orientation="vertical" flexItem sx={{ mx: 0.25, borderColor: palette.border }} />
              )}
              {index === 4 && (
                <Divider orientation="vertical" flexItem sx={{ mx: 0.25, borderColor: palette.border }} />
              )}
            </Box>
          ))}
        </Stack>

        <Box
          ref={editorRef}
          contentEditable={!disabled}
          suppressContentEditableWarning
          onInput={handleInput}
          role="textbox"
          aria-multiline="true"
          aria-label={label}
          sx={{
            minHeight,
            maxHeight,
            overflowY: 'auto',
            px: 1.5,
            py: 1.25,
            outline: 'none',
            fontSize: '0.875rem',
            lineHeight: 1.6,
            color: 'text.primary',
            cursor: disabled ? 'not-allowed' : 'text',
            '&:empty:before': {
              content: '"Start typing…"',
              color: 'text.disabled',
            },
            '& p': { my: 0.5 },
            '& ul, & ol': { pl: 2.5, my: 0.5 },
            '& a': { color: 'primary.main' },
          }}
        />
      </Box>

      {(helperText || error) && (
        <FormHelperText error={error} sx={{ mx: 0, mt: 0.75 }}>
          {helperText}
        </FormHelperText>
      )}
    </Box>
  );
}

RichTextEditor.propTypes = {
  label: PropTypes.string,
  value: PropTypes.string,
  onChange: PropTypes.func.isRequired,
  helperText: PropTypes.string,
  error: PropTypes.bool,
  disabled: PropTypes.bool,
  minHeight: PropTypes.number,
  maxHeight: PropTypes.number,
};

export default RichTextEditor;
