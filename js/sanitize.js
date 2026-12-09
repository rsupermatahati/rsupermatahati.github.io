/**
 * Helper keamanan untuk semua konten yang berasal dari API (Google Sheets/Apps Script).
 * - escapeHtml : untuk teks & nilai atribut yang diinterpolasi ke template HTML
 * - safeUrl    : validasi skema URL (blokir javascript:, data:, //evil.com)
 * - sanitizeHtml: allowlist tag/atribut untuk konten artikel yang memang berupa HTML
 */

function escapeHtml(value) {
  return String(value == null ? '' : value).replace(/[&<>"']/g, function (char) {
    return {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    }[char];
  });
}

function isSafeUrl(value) {
  const url = String(value == null ? '' : value).trim();
  if (!url) return false;

  // Tolak skema berbahaya dan URL protocol-relative
  if (/^(?:javascript|data|vbscript|file|blob):/i.test(url)) return false;
  if (/^\/\//.test(url)) return false;

  const hasScheme = /^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(url);
  if (!hasScheme) return true; // path relatif: /x, ./x, ../x, gambar.png, #anchor

  return /^(?:https?|mailto|tel):/i.test(url);
}

function safeUrl(value, fallback) {
  const url = String(value == null ? '' : value).trim();
  if (isSafeUrl(url)) return escapeHtml(url);
  return fallback ? escapeHtml(fallback) : '';
}

var SANITIZE_ALLOWED_TAGS = new Set([
  'P', 'BR', 'B', 'STRONG', 'I', 'EM', 'U', 'S', 'SMALL', 'SUB', 'SUP', 'MARK',
  'SPAN', 'DIV', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6',
  'UL', 'OL', 'LI', 'BLOCKQUOTE', 'PRE', 'CODE', 'HR',
  'A', 'IMG', 'FIGURE', 'FIGCAPTION',
  'TABLE', 'THEAD', 'TBODY', 'TFOOT', 'TR', 'TH', 'TD'
]);

var SANITIZE_ALLOWED_ATTRS = {
  A: ['href', 'title'],
  IMG: ['src', 'alt', 'title', 'width', 'height', 'loading'],
  '*': ['style']
};

var SANITIZE_SAFE_STYLE_PROPS = new Set([
  'text-align', 'font-weight', 'font-style', 'text-decoration',
  'color', 'background-color', 'vertical-align'
]);

function sanitizeStyle(styleValue) {
  return String(styleValue || '')
    .split(';')
    .filter(function (declaration) {
      const parts = declaration.split(':');
      if (parts.length < 2) return false;
      const prop = parts[0].trim().toLowerCase();
      const value = parts.slice(1).join(':');
      if (!SANITIZE_SAFE_STYLE_PROPS.has(prop)) return false;
      return !/(?:expression|javascript:|url\s*\()/i.test(value);
    })
    .join('; ');
}

function sanitizeHtml(dirty) {
  if (!dirty) return '';

  const doc = new DOMParser().parseFromString(String(dirty), 'text/html');

  // Buang total elemen yang bisa mengeksekusi script atau memuat resource berbahaya
  doc.querySelectorAll(
    'script, style, iframe, object, embed, link, meta, base, form, input, button, textarea, select, svg, math, template, noscript'
  ).forEach(function (el) { el.remove(); });

  function cleanNode(el) {
    Array.from(el.children).forEach(cleanNode);

    // Tag tidak dikenal: buka bungkusnya, konten tetap dipertahankan
    if (!SANITIZE_ALLOWED_TAGS.has(el.tagName)) {
      const parent = el.parentNode;
      if (parent) {
        while (el.firstChild) parent.insertBefore(el.firstChild, el);
        parent.removeChild(el);
      }
      return;
    }

    Array.from(el.attributes).forEach(function (attr) {
      const name = attr.name.toLowerCase();
      const allowed = SANITIZE_ALLOWED_ATTRS[el.tagName] || [];
      const globalAllowed = SANITIZE_ALLOWED_ATTRS['*'];

      if (name.indexOf('on') === 0 || (allowed.indexOf(name) === -1 && globalAllowed.indexOf(name) === -1)) {
        el.removeAttribute(attr.name);
        return;
      }

      if ((name === 'href' || name === 'src') && !isSafeUrl(attr.value)) {
        el.removeAttribute(attr.name);
        return;
      }

      if (name === 'style') {
        const cleaned = sanitizeStyle(attr.value);
        if (cleaned) {
          el.setAttribute('style', cleaned);
        } else {
          el.removeAttribute('style');
        }
      }
    });

    if (el.tagName === 'A' && /^https?:\/\//i.test(el.getAttribute('href') || '')) {
      el.setAttribute('rel', 'noopener noreferrer');
      el.setAttribute('target', '_blank');
    }
  }

  Array.from(doc.body.children).forEach(cleanNode);

  return doc.body.innerHTML;
}
