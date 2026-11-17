import PropTypes from 'prop-types';
import { Box } from '@mui/material';
import { plainTextToHtml, richTextContentSx, sanitizeRichHtml } from '../utils/richText';

function RichTextContent({ html, sx, ...boxProps }) {
  const content = sanitizeRichHtml(plainTextToHtml(html || ''));

  if (!content) return null;

  return (
    <Box
      {...boxProps}
      sx={{ ...richTextContentSx, ...sx }}
      dangerouslySetInnerHTML={{ __html: content }}
    />
  );
}

RichTextContent.propTypes = {
  html: PropTypes.string,
  sx: PropTypes.object,
};

export default RichTextContent;
