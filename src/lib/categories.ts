export const POST_CATEGORIES_SETTING_KEY = 'postCategoriesJson';

export const DEFAULT_POST_CATEGORIES: string[] = [
  'Berita',
  'Pengumuman',
  'Kegiatan Sekolah',
  'Kegiatan Ekstra',
  'OSIS',
  'Prestasi',
  'Kurikulum',
  'Kesiswaan',
  'PRISMA',
  'Literasi & Malini',
  'Budaya & Keagamaan',
  'SPMB / PPDB',
  'Humas & Kerja Sama',
  'Sarpras & Lingkungan',
];

export const EXTRA_ALLOWED_CATEGORIES: string[] = [
  'Kegiatan Ekstra',
  'Kegiatan Sekolah',
];

export const OSIS_ALLOWED_CATEGORIES: string[] = [
  'OSIS',
  'Kegiatan Sekolah',
  'Kegiatan Ekstra',
];

export function isCategoryInList(category: string, list: string[]): boolean {
  const target = String(category || '').trim().toLowerCase();
  if (!target) return false;
  return list.some((item) => item.trim().toLowerCase() === target);
}

export function isAchievementCategory(category?: string | null): boolean {
  return String(category || '').toLowerCase().includes('prestasi');
}

export function sanitizeCategoryList(list: string[]): string[] {
  const seen = new Set<string>();
  const cleaned: string[] = [];
  for (const raw of list) {
    const val = String(raw || '').trim().replace(/\s+/g, ' ').slice(0, 40);
    if (!val) continue;
    const key = val.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    cleaned.push(val);
  }
  return cleaned.length > 0 ? cleaned : [...DEFAULT_POST_CATEGORIES];
}

export function parsePostCategories(rawJson?: string | null): string[] {
  if (!rawJson) return [...DEFAULT_POST_CATEGORIES];
  try {
    const parsed = JSON.parse(rawJson);
    if (Array.isArray(parsed)) {
      const cleaned = sanitizeCategoryList(parsed.map(String));
      if (cleaned.length > 0) return cleaned;
    }
  } catch {
    // fallback ke daftar bawaan
  }
  return [...DEFAULT_POST_CATEGORIES];
}
