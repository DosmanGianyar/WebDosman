export interface SlideshowSlide {
  src: string;
  caption?: string;
}

export interface SlideshowConfig {
  slides: SlideshowSlide[];
  autoplay: boolean;
  interval: number;
}

export type HtmlContentSegment =
  | { type: 'html'; html: string }
  | { type: 'slideshow'; config: SlideshowConfig };

export function isSafeSlideUrl(url: string): boolean {
  const trimmed = (url || '').trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/')) return !trimmed.startsWith('//');
  return /^https?:\/\//i.test(trimmed);
}

export function decodeHtmlEntities(value: string): string {
  return (value || '')
    .replace(/&quot;|&#34;/gi, '"')
    .replace(/&#39;|&#x27;|&apos;/gi, "'")
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&amp;/gi, '&');
}

export function normalizeInterval(raw: unknown): number {
  if (raw === null || raw === undefined || String(raw).trim() === '') return 4000;
  const num = Number(raw);
  if (!Number.isFinite(num) || num <= 0) return 4000;
  return Math.min(15000, Math.max(2000, Math.round(num)));
}

export function parseSlideshowSlides(raw: string | null | undefined): SlideshowSlide[] {
  if (!raw) return [];
  const trimmed = raw.trim();
  if (!trimmed) return [];

  const candidates = [trimmed, decodeHtmlEntities(trimmed)];
  for (const candidate of candidates) {
    try {
      const parsed = JSON.parse(candidate);
      if (!Array.isArray(parsed)) continue;
      const slides: SlideshowSlide[] = [];
      for (const item of parsed) {
        if (!item || typeof item !== 'object') continue;
        const src = typeof (item as { src?: unknown }).src === 'string'
          ? (item as { src: string }).src.trim()
          : '';
        if (!isSafeSlideUrl(src)) continue;
        const rawCaption = (item as { caption?: unknown }).caption;
        const caption = typeof rawCaption === 'string' ? rawCaption.trim() : '';
        slides.push(caption ? { src, caption } : { src });
      }
      return slides;
    } catch {
      // Try next decoded candidate
    }
  }
  return [];
}

function readHtmlAttr(tag: string, attrName: string): string | null {
  const escaped = attrName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const doubleRe = new RegExp(`\\b${escaped}\\s*=\\s*"([^"]*)"`, 'i');
  const mDouble = tag.match(doubleRe);
  if (mDouble) return mDouble[1];

  const singleRe = new RegExp(`\\b${escaped}\\s*=\\s*'([^']*)'`, 'i');
  const mSingle = tag.match(singleRe);
  if (mSingle) return mSingle[1];

  const bareRe = new RegExp(`\\b${escaped}\\s*=\\s*([^\\s>"']+)`, 'i');
  const mBare = tag.match(bareRe);
  if (mBare) return mBare[1];

  return null;
}

const SLIDESHOW_BLOCK_RE =
  /<div\b(?:"[^"]*"|'[^']*'|[^>"'])*\bdata-dosman-slideshow\s*=\s*(?:"true"|'true'|true(?=\s|>))(?:"[^"]*"|'[^']*'|[^>"'])*>[\s\S]*?<\/div>/gi;

export function splitHtmlWithSlideshows(html: string): HtmlContentSegment[] {
  const source = html || '';
  if (!source) return [];

  SLIDESHOW_BLOCK_RE.lastIndex = 0;
  const segments: HtmlContentSegment[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = SLIDESHOW_BLOCK_RE.exec(source)) !== null) {
    const fullMatch = match[0];
    const startIdx = match.index;

    if (startIdx > lastIndex) {
      const beforeHtml = source.slice(lastIndex, startIdx);
      if (beforeHtml.trim()) {
        segments.push({ type: 'html', html: beforeHtml });
      }
    }

    const openTagMatch = fullMatch.match(/^<div\b[^>]*>/i);
    const openTag = openTagMatch ? openTagMatch[0] : fullMatch;
    const slides = parseSlideshowSlides(readHtmlAttr(openTag, 'data-slides'));
    const autoplayAttr = readHtmlAttr(openTag, 'data-autoplay');
    const intervalAttr = readHtmlAttr(openTag, 'data-interval');

    if (slides.length > 0) {
      segments.push({
        type: 'slideshow',
        config: {
          slides,
          autoplay: autoplayAttr !== 'false',
          interval: normalizeInterval(intervalAttr),
        },
      });
    }

    lastIndex = startIdx + fullMatch.length;
  }

  if (lastIndex < source.length) {
    const tailHtml = source.slice(lastIndex);
    if (tailHtml.trim()) {
      segments.push({ type: 'html', html: tailHtml });
    }
  }

  return segments;
}

const INLINE_IMG_SRC_RE = /<img\b[^>]*\bsrc\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>"']+))/gi;

/**
 * Menghitung total foto di dalam isi artikel HTML:
 * gabungan tag <img> inline dan seluruh slide pada blok slideshow.
 */
export function countArticlePhotos(html: string): number {
  const segments = splitHtmlWithSlideshows(html || '');
  let count = 0;

  for (const segment of segments) {
    if (segment.type === 'slideshow') {
      count += segment.config.slides.length;
      continue;
    }

    INLINE_IMG_SRC_RE.lastIndex = 0;
    let match: RegExpExecArray | null;
    while ((match = INLINE_IMG_SRC_RE.exec(segment.html)) !== null) {
      const src = (match[1] ?? match[2] ?? match[3] ?? '').trim();
      if (src) {
        count += 1;
      }
    }
  }

  return count;
}
