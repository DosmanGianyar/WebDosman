/**
 * Sanitasi HTML untuk mencegah Stored XSS pada konten artikel berita & halaman navigasi.
 * Mempertahankan format teks, gambar, video, slideshow (`data-dosman-slideshow`),
 * serta iframe dari domain tepercaya (YouTube, Google Maps/Docs/Drive, Instagram, Vimeo).
 */

const ALLOWED_IFRAME_HOSTS = new Set([
  'youtube.com',
  'www.youtube.com',
  'm.youtube.com',
  'youtube-nocookie.com',
  'www.youtube-nocookie.com',
  'player.vimeo.com',
  'maps.google.com',
  'www.google.com',
  'docs.google.com',
  'drive.google.com',
  'instagram.com',
  'www.instagram.com',
  'open.spotify.com',
]);

function isSafeIframeSrc(rawUrl: string): boolean {
  const clean = rawUrl.trim();
  if (!clean) return false;
  try {
    const parsed = new URL(clean, 'https://sman1-gianyar.sch.id');
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return false;
    const host = parsed.hostname.toLowerCase();
    if (!ALLOWED_IFRAME_HOSTS.has(host)) return false;
    if (host === 'www.google.com' && !parsed.pathname.startsWith('/maps')) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

function isDangerousUri(rawValue: string): boolean {
  // Hapus whitespace & control chars untuk mencegah bypass seperti "java\nscript:"
  const normalized = rawValue.replace(/[\u0000-\u0020\u007F]+/g, '').toLowerCase();
  return (
    normalized.startsWith('javascript:') ||
    normalized.startsWith('vbscript:') ||
    normalized.startsWith('data:text/html') ||
    normalized.startsWith('data:image/svg') ||
    normalized.startsWith('data:application/')
  );
}

export function sanitizeRichHtml(rawHtml?: string | null): string {
  let html = String(rawHtml || '');
  if (!html) return '';

  // 1. Hapus tag berbahaya beserta seluruh isinya
  html = html.replace(
    /<\s*(script|style|object|embed|applet|noscript|template|iframe\s[^>]*srcdoc)[^>]*>[\s\S]*?<\s*\/\s*(script|style|object|embed|applet|noscript|template|iframe)\s*>/gi,
    ''
  );
  // Hapus self-closing / unclosed dangerous tags
  html = html.replace(
    /<\s*\/?\s*(script|style|object|embed|applet|base|meta|link|form|input|textarea|button|select)\b[^>]*>/gi,
    ''
  );

  // 2. Validasi setiap <iframe> agar hanya domain aman yang diizinkan
  html = html.replace(
    /<\s*iframe\b([^>]*)>([\s\S]*?)<\s*\/\s*iframe\s*>/gi,
    (_full, attrs: string) => {
      const srcMatch =
        attrs.match(/\bsrc\s*=\s*"([^"]*)"/i) ||
        attrs.match(/\bsrc\s*=\s*'([^']*)'/i) ||
        attrs.match(/\bsrc\s*=\s*([^\s>]+)/i);
      const src = srcMatch ? srcMatch[1] : '';
      if (!isSafeIframeSrc(src)) return '';
      const cleanAttrs = attrs
        .replace(/\s+on[a-z0-9_-]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
        .replace(/\s+srcdoc\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '');
      return `<iframe${cleanAttrs}></iframe>`;
    }
  );
  // Hapus iframe unclosed yang tersisa
  html = html.replace(/<\s*iframe\b[^>]*>/gi, '');

  // 3. Hapus semua atribut event handler (onclick, onerror, onload, dll.)
  html = html.replace(/\s+on[a-z0-9_-]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '');

  // 4. Hapus srcdoc / formaction berbahaya
  html = html.replace(/\s+(?:srcdoc|formaction)\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '');

  // 5. Bersihkan protokol berbahaya pada href, src, action, poster, xlink:href
  html = html.replace(
    /\b(href|src|action|poster|xlink:href)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/gi,
    (match, attr: string, dq?: string, sq?: string, bare?: string) => {
      const val = dq ?? sq ?? bare ?? '';
      if (isDangerousUri(val)) {
        return `${attr}="#"`;
      }
      return match;
    }
  );

  // 6. Hapus expression() / url(javascript:) dalam inline style
  html = html.replace(
    /\bstyle\s*=\s*(?:"([^"]*)"|'([^']*)')/gi,
    (match, dq?: string, sq?: string) => {
      const val = dq ?? sq ?? '';
      if (/expression\s*\(|javascript\s*:|vbscript\s*:|@import|behavior\s*:/i.test(val)) {
        return '';
      }
      return match;
    }
  );

  return html;
}
