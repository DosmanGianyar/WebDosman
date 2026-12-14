export type PostStudentOrgType = 'osis' | 'mpk';

export interface PostOrgBadgeMeta {
  type: PostStudentOrgType;
  shortLabel: string;
  fullLabel: string;
  topBarClass: string;
  cardBorderClass: string;
  badgeClass: string;
  dotClass: string;
}

/**
 * Deteksi apakah artikel berasal dari organisasi induk siswa (OSIS atau MPK)
 * berdasarkan `post.unit` maupun `post.category`.
 */
export function detectPostStudentOrg(post: {
  unit?: string | null;
  category?: string | null;
}): PostStudentOrgType | null {
  const unitTokens = String(post.unit || '')
    .split(/[,;|]+/)
    .map((part) => part.trim().toUpperCase())
    .filter(Boolean);

  for (const token of unitTokens) {
    if (token === 'OSIS' || token.startsWith('OSIS ')) return 'osis';
    if (token === 'MPK' || token.startsWith('MPK ')) return 'mpk';
  }

  const cat = String(post.category || '').trim().toUpperCase();
  if (cat === 'OSIS' || /\bOSIS\b/.test(cat)) return 'osis';
  if (cat === 'MPK' || /\bMPK\b/.test(cat)) return 'mpk';

  return null;
}

/**
 * Aksen visual halus (tidak ramai) untuk membedakan artikel OSIS & MPK
 * dari artikel ekstrakurikuler / berita umum.
 */
export function getPostOrgBadgeMeta(post: {
  unit?: string | null;
  category?: string | null;
}): PostOrgBadgeMeta | null {
  const type = detectPostStudentOrg(post);
  if (type === 'osis') {
    return {
      type: 'osis',
      shortLabel: 'OSIS',
      fullLabel: 'OSIS DOSMAN',
      topBarClass: 'h-1 w-full bg-gradient-to-r from-[#0B2A4A] via-[#D4AF37] to-[#058FD3]',
      cardBorderClass: 'border-amber-200/90 hover:border-amber-400/80',
      badgeClass:
        'inline-flex items-center gap-1.5 bg-amber-50/95 text-amber-900 border border-amber-300/80 px-2.5 py-0.5 rounded-full text-[11px] font-bold tracking-wide shrink-0',
      dotClass: 'w-1.5 h-1.5 rounded-full bg-amber-500 shrink-0',
    };
  }
  if (type === 'mpk') {
    return {
      type: 'mpk',
      shortLabel: 'MPK',
      fullLabel: 'MPK DOSMAN',
      topBarClass: 'h-1 w-full bg-gradient-to-r from-[#1E1B4B] via-[#4F46E5] to-[#0EA5E9]',
      cardBorderClass: 'border-indigo-200/90 hover:border-indigo-400/80',
      badgeClass:
        'inline-flex items-center gap-1.5 bg-indigo-50/95 text-indigo-900 border border-indigo-300/80 px-2.5 py-0.5 rounded-full text-[11px] font-bold tracking-wide shrink-0',
      dotClass: 'w-1.5 h-1.5 rounded-full bg-indigo-600 shrink-0',
    };
  }
  return null;
}
