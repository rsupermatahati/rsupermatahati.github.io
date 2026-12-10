/**
 * Helper keamanan untuk semua konten yang berasal dari API (Google Sheets/Apps Script).
 * - escapeHtml : untuk teks & nilai atribut yang diinterpolasi ke template HTML
 * - safeUrl    : validasi skema URL (blokir javascript:, data:, //evil.com)
 * - sanitizeHtml: allowlist tag/atribut untuk konten artikel yang memang berupa HTML
 * - Embed (iframe) hanya diizinkan dari host terpercaya: YouTube, Google, Facebook,
 *   Instagram, X/Twitter, dan TikTok. Semua iframe lain dibuang.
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

// Host yang boleh dipasang sebagai iframe embed (termasuk subdomainnya).
var SANITIZE_ALLOWED_EMBED_HOSTS = [
  'youtube.com',
  'youtube-nocookie.com',
  'google.com',
  'facebook.com',
  'instagram.com',
  'twitter.com',
  'x.com',
  'tiktok.com'
];

// Normalisasi URL embed: protokol-relatif (//host/...) dan http:// dipaksa ke https.
// Mengembalikan string kosong jika host tidak ada di allowlist.
function normalizeEmbedUrl(value) {
  var url = String(value == null ? '' : value).trim();
  if (!url) return '';

  if (url.indexOf('//') === 0) {
    url = 'https:' + url;
  } else if (/^http:\/\//i.test(url)) {
    url = 'https://' + url.slice('http://'.length);
  }

  if (!/^https:\/\//i.test(url)) return '';

  var parsed;
  try {
    parsed = new URL(url);
  } catch (e) {
    return '';
  }

  var host = parsed.hostname.toLowerCase().replace(/^www\./, '');
  var allowed = SANITIZE_ALLOWED_EMBED_HOSTS.some(function (domain) {
    return host === domain || host.slice(-(domain.length + 1)) === '.' + domain;
  });

  return allowed ? parsed.href : '';
}

var SANITIZE_ALLOWED_TAGS = new Set([
  'P', 'BR', 'B', 'STRONG', 'I', 'EM', 'U', 'S', 'SMALL', 'SUB', 'SUP', 'MARK',
  'SPAN', 'DIV', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6',
  'UL', 'OL', 'LI', 'BLOCKQUOTE', 'PRE', 'CODE', 'HR',
  'A', 'IMG', 'FIGURE', 'FIGCAPTION', 'IFRAME',
  'TABLE', 'THEAD', 'TBODY', 'TFOOT', 'TR', 'TH', 'TD'
]);

var SANITIZE_ALLOWED_ATTRS = {
  A: ['href', 'title'],
  IMG: ['src', 'alt', 'title', 'width', 'height', 'loading'],
  IFRAME: ['src', 'title', 'width', 'height', 'frameborder', 'allow', 'allowfullscreen', 'referrerpolicy', 'loading'],
  '*': ['style', 'class', 'dir', 'lang']
};

var SANITIZE_SAFE_STYLE_PROPS = new Set([
  // Teks & tipografi
  'text-align', 'font', 'font-family', 'font-size', 'font-weight', 'font-style',
  'font-variant', 'line-height', 'letter-spacing', 'word-spacing', 'text-indent',
  'text-decoration', 'text-transform', 'text-shadow', 'white-space', 'word-break',
  'word-wrap', 'overflow-wrap', 'color', 'direction',
  // Latar
  'background', 'background-color', 'background-image', 'background-repeat',
  'background-position', 'background-size', 'background-clip',
  // Jarak & ukuran
  'margin', 'margin-top', 'margin-right', 'margin-bottom', 'margin-left',
  'padding', 'padding-top', 'padding-right', 'padding-bottom', 'padding-left',
  'width', 'height', 'min-width', 'min-height', 'max-width', 'max-height',
  'box-sizing', 'aspect-ratio',
  // Border
  'border', 'border-top', 'border-right', 'border-bottom', 'border-left',
  'border-color', 'border-style', 'border-width', 'border-radius',
  'border-collapse', 'border-spacing',
  // Layout
  'display', 'float', 'clear', 'overflow', 'overflow-x', 'overflow-y',
  'vertical-align', 'opacity', 'box-shadow', 'visibility',
  'flex', 'flex-direction', 'flex-wrap', 'flex-grow', 'flex-shrink', 'flex-basis',
  'align-items', 'align-content', 'align-self',
  'justify-content', 'justify-items', 'justify-self',
  'gap', 'row-gap', 'column-gap', 'order',
  'grid-template-columns', 'grid-template-rows', 'grid-column', 'grid-row',
  // List & tabel
  'list-style', 'list-style-type', 'list-style-position',
  'table-layout', 'caption-side'
]);

// Nilai CSS yang bisa mengeksekusi script / memuat resource eksternal.
var SANITIZE_BLOCKED_CSS_VALUE = /expression\s*\(|javascript\s*:|vbscript\s*:|url\s*\(|@import|behavior\s*:|-moz-binding|\\/i;

function sanitizeStyle(styleValue) {
  return String(styleValue || '')
    .split(';')
    .filter(function (declaration) {
      const parts = declaration.split(':');
      if (parts.length < 2) return false;
      const prop = parts[0].trim().toLowerCase();
      const value = parts.slice(1).join(':');
      const isCustomProp = prop.indexOf('--') === 0;
      if (!SANITIZE_SAFE_STYLE_PROPS.has(prop) && !isCustomProp) return false;
      return !SANITIZE_BLOCKED_CSS_VALUE.test(value);
    })
    .join('; ');
}

function sanitizeHtml(dirty) {
  if (!dirty) return '';

  const doc = new DOMParser().parseFromString(String(dirty), 'text/html');

  // Buang total elemen yang bisa mengeksekusi script atau memuat resource berbahaya.
  // IFRAME tidak dibuang di sini, tetapi src-nya divalidasi ketat terhadap allowlist host.
  doc.querySelectorAll(
    'script, style, object, embed, link, meta, base, form, input, button, textarea, select, svg, math, template, noscript'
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

      if (el.tagName === 'IFRAME' && name === 'src') {
        const normalizedSrc = normalizeEmbedUrl(attr.value);
        if (normalizedSrc) {
          el.setAttribute('src', normalizedSrc);
        } else {
          el.removeAttribute(attr.name);
        }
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

    // Iframe tanpa src yang lolos allowlist tidak ada gunanya: buang sekalian.
    if (el.tagName === 'IFRAME' && !el.getAttribute('src')) {
      el.remove();
      return;
    }

    if (el.tagName === 'A' && /^https?:\/\//i.test(el.getAttribute('href') || '')) {
      el.setAttribute('rel', 'noopener noreferrer');
      el.setAttribute('target', '_blank');
    }
  }

  Array.from(doc.body.children).forEach(cleanNode);

  return doc.body.innerHTML;
}
