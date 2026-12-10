export interface InstagramEmbedInfo {
  type: 'p' | 'reel' | 'tv';
  code: string;
  canonicalUrl: string;
  embedUrl: string;
}

const IG_URL_PATTERN =
  /https?:\/\/(?:www\.)?instagram\.com\/(?:[A-Za-z0-9_.]+\/)?(p|reel|tv)\/([A-Za-z0-9_-]{5,40})\/?/i;

const IG_URL_GLOBAL_PATTERN =
  /https?:\/\/(?:www\.)?instagram\.com\/(?:[A-Za-z0-9_.]+\/)?(p|reel|tv)\/([A-Za-z0-9_-]{5,40})\/?/gi;

export function parseInstagramPostUrl(raw: string): InstagramEmbedInfo | null {
  const trimmed = (raw || '').trim();
  if (!trimmed) return null;
  const match = trimmed.match(IG_URL_PATTERN);
  if (!match) return null;

  const type = match[1].toLowerCase() as 'p' | 'reel' | 'tv';
  const code = match[2];
  return {
    type,
    code,
    canonicalUrl: `https://www.instagram.com/${type}/${code}/`,
    embedUrl: `https://www.instagram.com/${type}/${code}/embed/captioned/`,
  };
}

export function extractInstagramEmbedsFromHtml(html: string): InstagramEmbedInfo[] {
  if (!html) return [];
  const seen = new Set<string>();
  const results: InstagramEmbedInfo[] = [];

  for (const match of html.matchAll(IG_URL_GLOBAL_PATTERN)) {
    const type = match[1].toLowerCase() as 'p' | 'reel' | 'tv';
    const code = match[2];
    const key = `${type}/${code}`;
    if (seen.has(key)) continue;
    seen.add(key);
    results.push({
      type,
      code,
      canonicalUrl: `https://www.instagram.com/${type}/${code}/`,
      embedUrl: `https://www.instagram.com/${type}/${code}/embed/captioned/`,
    });
  }

  return results;
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function buildInstagramLinkBlockHtml(info: InstagramEmbedInfo): string {
  const label = info.type === 'reel' ? 'Lihat Reels Instagram' : 'Lihat Postingan Instagram';
  return `<p><strong>Instagram:</strong> <a href="${info.canonicalUrl}" target="_blank" rel="noopener noreferrer">${label} (${info.canonicalUrl})</a></p>`;
}

export function formatInstagramCaptionToHtml(rawCaption: string): {
  suggestedTitle: string;
  html: string;
  hashtags: string[];
} {
  const normalized = (rawCaption || '').replace(/\r\n?/g, '\n').trim();
  if (!normalized) {
    return { suggestedTitle: '', html: '', hashtags: [] };
  }

  const hashtagMatches = normalized.match(/#[A-Za-z0-9_]+/g) || [];
  const hashtags = Array.from(new Set(hashtagMatches)).slice(0, 12);

  // Pisahkan blok paragraf dan buang baris yang hanya berisi hashtag/titik pemisah
  const rawParagraphs = normalized
    .split(/\n{2,}/)
    .map((block) =>
      block
        .split('\n')
        .map((line) => line.trim())
        .filter((line) => {
          if (!line) return false;
          if (/^[.\-_=•·*~\s]+$/.test(line)) return false;
          const withoutTags = line.replace(/#[A-Za-z0-9_]+/g, '').trim();
          return withoutTags.length > 0;
        })
        .map((line) => line.replace(/\s*#[A-Za-z0-9_]+/g, '').trim())
        .filter(Boolean)
        .join(' ')
    )
    .filter(Boolean);

  const paragraphs = rawParagraphs.length > 0 ? rawParagraphs : [normalized];
  const firstClean = paragraphs[0]
    .replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, '')
    .replace(/\s+/g, ' ')
    .trim();
  const suggestedTitle =
    firstClean.length > 110 ? `${firstClean.slice(0, 107).trim()}...` : firstClean;

  const htmlParts = paragraphs.map((p) => `<p>${escapeHtml(p)}</p>`);
  if (hashtags.length > 0) {
    htmlParts.push(`<p><em>Tagar terkait: ${escapeHtml(hashtags.join(' '))}</em></p>`);
  }

  return {
    suggestedTitle,
    html: htmlParts.join('\n'),
    hashtags,
  };
}
