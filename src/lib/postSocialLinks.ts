export type SocialPlatform = 'instagram' | 'tiktok' | 'youtube' | 'facebook' | 'x' | 'website';

export interface PostSocialLink {
  platform: SocialPlatform;
  label: string;
  url: string;
}

export const MAX_POST_SOCIAL_LINKS = 6;

export const SOCIAL_PLATFORM_META: Record<
  SocialPlatform,
  {
    name: string;
    placeholder: string;
    badgeClass: string;
  }
> = {
  instagram: {
    name: 'Instagram',
    placeholder: 'https://instagram.com/namaakun atau @namaakun',
    badgeClass:
      'bg-gradient-to-tr from-[#f58529]/12 via-[#dd2a7b]/12 to-[#8134af]/12 text-[#c13584] border-[#dd2a7b]/30 hover:from-[#f58529] hover:via-[#dd2a7b] hover:to-[#8134af] hover:text-white hover:border-transparent',
  },
  tiktok: {
    name: 'TikTok',
    placeholder: 'https://tiktok.com/@namaakun atau @namaakun',
    badgeClass:
      'bg-slate-900/8 text-slate-900 border-slate-900/20 hover:bg-slate-900 hover:text-white hover:border-transparent',
  },
  youtube: {
    name: 'YouTube',
    placeholder: 'https://youtube.com/@namachannel atau link video',
    badgeClass:
      'bg-[#FF0000]/10 text-[#DC2626] border-[#FF0000]/25 hover:bg-[#FF0000] hover:text-white hover:border-transparent',
  },
  facebook: {
    name: 'Facebook',
    placeholder: 'https://facebook.com/namahalaman',
    badgeClass:
      'bg-[#1877F2]/10 text-[#1877F2] border-[#1877F2]/25 hover:bg-[#1877F2] hover:text-white hover:border-transparent',
  },
  x: {
    name: 'X / Twitter',
    placeholder: 'https://x.com/namaakun atau @namaakun',
    badgeClass:
      'bg-slate-800/10 text-slate-800 border-slate-800/20 hover:bg-slate-900 hover:text-white hover:border-transparent',
  },
  website: {
    name: 'Tautan Lain',
    placeholder: 'https://contoh.com/...',
    badgeClass:
      'bg-sky-50 text-[#015F91] border-sky-200 hover:bg-[#058fd3] hover:text-white hover:border-transparent',
  },
};

const VALID_PLATFORMS = new Set<SocialPlatform>([
  'instagram',
  'tiktok',
  'youtube',
  'facebook',
  'x',
  'website',
]);

export function detectSocialPlatform(rawUrl: string): SocialPlatform {
  const lower = rawUrl.trim().toLowerCase();
  if (lower.includes('instagram.com') || lower.includes('instagr.am')) return 'instagram';
  if (lower.includes('tiktok.com') || lower.includes('vm.tiktok.com')) return 'tiktok';
  if (lower.includes('youtube.com') || lower.includes('youtu.be')) return 'youtube';
  if (lower.includes('facebook.com') || lower.includes('fb.com') || lower.includes('fb.watch')) {
    return 'facebook';
  }
  if (lower.includes('twitter.com') || lower.includes('x.com/')) return 'x';
  return 'website';
}

export function normalizeSocialUrl(
  rawInput: string,
  preferredPlatform?: SocialPlatform
): string | null {
  const trimmed = rawInput.trim();
  if (!trimmed) return null;

  // Support @handle shortcut for common platforms
  if (trimmed.startsWith('@') && !trimmed.includes(' ') && !trimmed.includes('/')) {
    const handle = trimmed.replace(/^@+/, '').trim();
    if (!handle) return null;
    if (preferredPlatform === 'tiktok') return `https://www.tiktok.com/@${handle}`;
    if (preferredPlatform === 'youtube') return `https://www.youtube.com/@${handle}`;
    if (preferredPlatform === 'x') return `https://x.com/${handle}`;
    if (preferredPlatform === 'facebook') return `https://www.facebook.com/${handle}`;
    return `https://www.instagram.com/${handle}/`;
  }

  let candidate = trimmed;
  if (!/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(candidate)) {
    candidate = `https://${candidate}`;
  }

  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null;
    }
    if (!parsed.hostname || !parsed.hostname.includes('.')) {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}

export function deriveSocialLinkLabel(link: PostSocialLink): string {
  const cleanLabel = link.label.trim();
  if (cleanLabel) return cleanLabel;

  try {
    const parsed = new URL(link.url);
    const segments = parsed.pathname.split('/').filter(Boolean);
    if (link.platform === 'instagram' && segments[0]) {
      const first = segments[0];
      if (!['p', 'reel', 'reels', 'tv', 'stories', 'explore'].includes(first.toLowerCase())) {
        return `@${first.replace(/^@/, '')}`;
      }
      return 'Instagram';
    }
    if (link.platform === 'tiktok' && segments[0]) {
      const first = segments[0];
      return first.startsWith('@') ? first : `@${first}`;
    }
    if (link.platform === 'youtube' && segments[0]?.startsWith('@')) {
      return segments[0];
    }
    if (link.platform === 'x' && segments[0] && segments[0].toLowerCase() !== 'i') {
      return `@${segments[0].replace(/^@/, '')}`;
    }
    if (link.platform === 'website') {
      return parsed.hostname.replace(/^www\./i, '');
    }
  } catch {
    // ignore
  }
  return SOCIAL_PLATFORM_META[link.platform]?.name || 'Tautan';
}

export function sanitizePostSocialLinks(input: unknown): PostSocialLink[] {
  let rawList: unknown[] = [];
  if (typeof input === 'string') {
    const trimmed = input.trim();
    if (!trimmed) return [];
    try {
      const parsed = JSON.parse(trimmed);
      if (Array.isArray(parsed)) rawList = parsed;
    } catch {
      return [];
    }
  } else if (Array.isArray(input)) {
    rawList = input;
  } else {
    return [];
  }

  const result: PostSocialLink[] = [];
  const seen = new Set<string>();

  for (const item of rawList) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    const rawPlatform = String(obj.platform || '').trim().toLowerCase() as SocialPlatform;
    const preferredPlatform = VALID_PLATFORMS.has(rawPlatform) ? rawPlatform : undefined;
    const rawUrl = String(obj.url || '').trim();
    const normalizedUrl = normalizeSocialUrl(rawUrl, preferredPlatform);
    if (!normalizedUrl) continue;

    const dedupeKey = normalizedUrl.toLowerCase();
    if (seen.has(dedupeKey)) continue;
    seen.add(dedupeKey);

    const detected = detectSocialPlatform(normalizedUrl);
    const platform: SocialPlatform =
      detected !== 'website' ? detected : preferredPlatform || 'website';
    const label = String(obj.label || '').trim().slice(0, 60);

    result.push({ platform, label, url: normalizedUrl });
    if (result.length >= MAX_POST_SOCIAL_LINKS) break;
  }

  return result;
}

export function parsePostSocialLinks(raw?: string | null): PostSocialLink[] {
  if (!raw || !raw.trim()) return [];
  return sanitizePostSocialLinks(raw);
}

export function serializePostSocialLinks(input: unknown): string {
  const sanitized = sanitizePostSocialLinks(input);
  return sanitized.length > 0 ? JSON.stringify(sanitized) : '';
}
