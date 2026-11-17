const ALLOWED_TAGS = new Set([
  'p', 'br', 'strong', 'b', 'em', 'i', 'u', 'ul', 'ol', 'li', 'a', 'span', 'div',
]);

function escapeHtml(text) {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function isRichHtml(value) {
  return /<[a-z][\s\S]*>/i.test(value || '');
}

export function plainTextToHtml(text) {
  if (!text) return '';
  if (isRichHtml(text)) return text;

  return text
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.trim())
    .filter(Boolean)
    .map((paragraph) => `<p>${escapeHtml(paragraph).replace(/\n/g, '<br>')}</p>`)
    .join('');
}

export function stripHtml(html) {
  if (!html) return '';
  if (!isRichHtml(html)) return html.trim();

  return html
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n\n')
    .replace(/<\/li>/gi, '\n')
    .replace(/<li[^>]*>/gi, '• ')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

export function sanitizeRichHtml(html) {
  if (!html || typeof html !== 'string') return '';

  if (typeof DOMParser !== 'undefined') {
    const doc = new DOMParser().parseFromString(html, 'text/html');
    const sanitizeNode = (node) => {
      [...node.childNodes].forEach((child) => {
        if (child.nodeType === Node.TEXT_NODE) return;

        if (child.nodeType === Node.ELEMENT_NODE) {
          const tag = child.tagName.toLowerCase();
          if (!ALLOWED_TAGS.has(tag)) {
            const fragment = doc.createDocumentFragment();
            while (child.firstChild) {
              fragment.appendChild(child.firstChild);
            }
            child.replaceWith(fragment);
            return;
          }

          [...child.attributes].forEach((attr) => {
            const name = attr.name.toLowerCase();
            if (name.startsWith('on') || (tag !== 'a' && name !== 'style')) {
              child.removeAttribute(attr.name);
            }
          });

          if (tag === 'a') {
            const href = child.getAttribute('href') || '';
            if (!/^https?:\/\//i.test(href) && !/^mailto:/i.test(href)) {
              child.removeAttribute('href');
            } else {
              child.setAttribute('rel', 'noopener noreferrer');
              child.setAttribute('target', '_blank');
            }
          }
        }

        sanitizeNode(child);
      });
    };

    sanitizeNode(doc.body);
    return doc.body.innerHTML.trim();
  }

  return html
    .replace(/<script[\s\S]*?>[\s\S]*?<\/script>/gi, '')
    .replace(/\son\w+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
    .trim();
}

export const richTextContentSx = {
  '& p': { mb: 1, '&:last-child': { mb: 0 } },
  '& ul, & ol': { pl: 2.5, mb: 1, mt: 0.5 },
  '& li': { mb: 0.35 },
  '& a': { color: 'primary.main', textDecoration: 'underline' },
  '& strong, & b': { fontWeight: 600 },
};
