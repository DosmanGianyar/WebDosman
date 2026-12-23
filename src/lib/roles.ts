import { matchesAnyUnit, parseUnits } from '@/lib/simak';
import {
  EXTRA_ALLOWED_CATEGORIES,
  OSIS_ALLOWED_CATEGORIES,
  PEMBINA_ALLOWED_CATEGORIES,
  isAchievementCategory,
  isCategoryInList,
  normalizePostCategory,
} from '@/lib/categories';

export type UserRole =
  | 'superadmin'
  | 'admin_guru'
  | 'kontributor_siswa'
  | 'admin_kegiatan';

const GLOBAL_ADMIN_UNITS = new Set([
  'guru moderator',
  'humas',
  'kurikulum',
  'kesiswaan',
  'admin sekolah',
  'tim it',
  'tim it dosman',
  'kepala sekolah',
  'semua',
]);

export function normalizeRole(role?: string | null): UserRole {
  if (role === 'superadmin') return 'superadmin';
  if (role === 'kontributor_siswa') return 'kontributor_siswa';
  if (role === 'admin_kegiatan') return 'admin_kegiatan';
  return 'admin_guru';
}

export function isEventAdmin(role?: string | null): boolean {
  return normalizeRole(role) === 'admin_kegiatan';
}

export function getDefaultDashboardPath(session: {
  role?: string | null;
  managedEventSlug?: string | null;
}): string {
  const role = normalizeRole(session.role);
  if (role === 'admin_kegiatan') {
    const slug = String(session.managedEventSlug || '').trim();
    return slug ? `/panel-kegiatan/${encodeURIComponent(slug)}` : '/login';
  }
  return role === 'kontributor_siswa' ? '/kontributor' : '/admin';
}

export function canApproveContent(role?: string | null): boolean {
  const r = normalizeRole(role);
  return r === 'superadmin' || r === 'admin_guru';
}

export function isSuperAdmin(role?: string | null): boolean {
  return normalizeRole(role) === 'superadmin';
}

/**
 * Guru yang ditunjuk dari SIMAK sebagai Admin Artikel Web:
 * bisa memverifikasi/mengelola semua artikel, prestasi, galeri, halaman navigasi,
 * serta seluruh struktur organisasi, TANPA akses sinkronisasi SIMAK & pengaturan global.
 */
export function isArticleAdmin(
  role?: string | null,
  externalRole?: string | null
): boolean {
  return (
    normalizeRole(role) === 'admin_guru' &&
    String(externalRole || '').trim().toLowerCase() === 'admin_artikel'
  );
}

/**
 * Menentukan apakah akun admin_guru dibatasi pada unit ekstrakurikuler/OSIS binaannya (Pembina).
 */
export function isScopedPembina(
  role?: string | null,
  unit?: string | null,
  externalRole?: string | null
): boolean {
  if (normalizeRole(role) !== 'admin_guru') return false;
  if (isArticleAdmin(role, externalRole)) return false;
  if (String(externalRole || '').trim().toLowerCase() === 'pembina') return true;
  const units = parseUnits(unit);
  if (units.length === 0) return false;
  return !units.some((u) => GLOBAL_ADMIN_UNITS.has(u.toLowerCase()));
}

/**
 * Superadmin atau Admin Guru pengelola tingkat sekolah (akses penuh termasuk sinkron SIMAK & pengaturan).
 */
export function canManageGlobalAdmin(
  role?: string | null,
  unit?: string | null,
  externalRole?: string | null
): boolean {
  if (isSuperAdmin(role)) return true;
  if (isArticleAdmin(role, externalRole)) return false;
  return (
    normalizeRole(role) === 'admin_guru' &&
    !isScopedPembina(role, unit, externalRole)
  );
}

/**
 * Admin sekolah global ATAU Guru Admin Artikel: berwenang memoderasi semua artikel,
 * prestasi, dan galeri lintas ekstrakurikuler/unit.
 */
export function canModerateAllContent(
  role?: string | null,
  unit?: string | null,
  externalRole?: string | null
): boolean {
  return (
    canManageGlobalAdmin(role, unit, externalRole) ||
    isArticleAdmin(role, externalRole)
  );
}

export const MAX_EXTRA_ARTICLE_PHOTOS = 10;

/**
 * Batas jumlah foto di dalam isi artikel (foto inline + foto di slideshow).
 * Admin Sekolah (superadmin, admin_guru global, admin_artikel) tidak dibatasi (null).
 * Akun ekstrakurikuler / OSIS / MPK (kontributor siswa & pembina ekstra) dibatasi 10 foto per artikel.
 */
export function getMaxArticlePhotos(
  role?: string | null,
  unit?: string | null,
  externalRole?: string | null
): number | null {
  return canModerateAllContent(role, unit, externalRole) ? null : MAX_EXTRA_ARTICLE_PHOTOS;
}

/**
 * Admin sekolah global ATAU Guru Admin Artikel: berwenang mengedit Halaman Navigasi
 * dan semua Struktur Organisasi (Sekolah, OSIS, MPK, serta seluruh Ekstrakurikuler).
 */
export function canManageEditorialAndOrgs(
  role?: string | null,
  unit?: string | null,
  externalRole?: string | null
): boolean {
  return canModerateAllContent(role, unit, externalRole);
}

/**
 * Memeriksa apakah daftar unit mencakup organisasi OSIS.
 */
export function isOsisUnit(unit?: string | null): boolean {
  return parseUnits(unit).some((u) => u.toLowerCase().includes('osis'));
}

/**
 * Memeriksa apakah daftar unit mencakup organisasi OSIS atau MPK.
 */
export function isOsisOrMpkUnit(unit?: string | null): boolean {
  return parseUnits(unit).some((u) => {
    const lower = u.toLowerCase();
    return lower.includes('osis') || lower.includes('mpk');
  });
}

/**
 * Artikel kategori Prestasi hanya dapat dibuat/dikelola oleh Admin Sekolah, Admin Artikel, atau akun unit OSIS.
 */
export function canManageAchievementPosts(
  role?: string | null,
  unit?: string | null,
  externalRole?: string | null
): boolean {
  return canModerateAllContent(role, unit, externalRole) || isOsisUnit(unit);
}

/**
 * Mengambil nama unit dari field `unit`, atau mengekstrak kurung terakhir dari `authorName` (termasuk kurung bersarang).
 */
export function resolvePostUnit(post: {
  unit?: string | null;
  authorName?: string | null;
}): string {
  const direct = String(post.unit || '').trim();
  if (direct) return direct;
  const author = String(post.authorName || '').trim();
  if (!author.endsWith(')')) return '';
  let depth = 0;
  for (let i = author.length - 1; i >= 0; i--) {
    if (author[i] === ')') depth++;
    else if (author[i] === '(') {
      depth--;
      if (depth === 0) {
        return author.slice(i + 1, -1).trim();
      }
    }
  }
  return '';
}

export function canModerateScopedItem(
  session: {
    userId: number;
    role?: string | null;
    unit?: string | null;
    externalRole?: string | null;
  },
  item: {
    authorId?: number | null;
    unit?: string | null;
    authorName?: string | null;
    album?: string | null;
  }
): boolean {
  if (canModerateAllContent(session.role, session.unit, session.externalRole)) {
    return true;
  }
  if (isScopedPembina(session.role, session.unit, session.externalRole)) {
    if (item.authorId != null && item.authorId === session.userId) return true;
    const itemUnit = resolvePostUnit(item) || String(item.album || '').trim();
    return Boolean(itemUnit) && matchesAnyUnit(session.unit, itemUnit);
  }
  return false;
}

/** Daftar kategori konten yang boleh dipilih di UI sesuai peran dan unit akun. */
export function getAllowedPostCategories(params: {
  role?: string | null;
  unit?: string | null;
  externalRole?: string | null;
  allCategories: string[];
  includeAchievement?: boolean;
}): string[] {
  const { role, unit, externalRole, allCategories, includeAchievement } = params;
  if (canModerateAllContent(role, unit, externalRole)) {
    return includeAchievement === false
      ? allCategories.filter((c) => !isAchievementCategory(c))
      : allCategories;
  }
  if (isOsisOrMpkUnit(unit)) {
    return includeAchievement && isOsisUnit(unit)
      ? [...OSIS_ALLOWED_CATEGORIES, 'Prestasi']
      : [...OSIS_ALLOWED_CATEGORIES];
  }
  if (isScopedPembina(role, unit, externalRole)) {
    return [...PEMBINA_ALLOWED_CATEGORIES];
  }
  return [...EXTRA_ALLOWED_CATEGORIES];
}

/** Validasi backend apakah kategori konten diizinkan untuk peran & unit pembuat/pengubah konten. */
export function isPostCategoryAllowed(params: {
  role?: string | null;
  unit?: string | null;
  externalRole?: string | null;
  category: string;
}): { ok: true } | { ok: false; error: string } {
  const { role, unit, externalRole } = params;
  const category = normalizePostCategory(params.category);
  if (canModerateAllContent(role, unit, externalRole)) {
    return { ok: true };
  }
  if (isAchievementCategory(category)) {
    if (isOsisUnit(unit)) return { ok: true };
    return {
      ok: false,
      error:
        'Prestasi siswa wajib dilaporkan melalui aplikasi SIMAK DOSMAN (artikel kategori Prestasi hanya dapat dikelola Admin Sekolah atau OSIS).',
    };
  }
  if (isOsisOrMpkUnit(unit)) {
    if (isCategoryInList(category, OSIS_ALLOWED_CATEGORIES)) {
      return { ok: true };
    }
    return {
      ok: false,
      error: isOsisUnit(unit)
        ? 'Akun OSIS hanya dapat menggunakan kategori OSIS, Kegiatan Sekolah, Ekstrakurikuler, atau Prestasi.'
        : 'Akun MPK hanya dapat menggunakan kategori OSIS, Kegiatan Sekolah, atau Ekstrakurikuler.',
    };
  }
  if (isScopedPembina(role, unit, externalRole)) {
    if (isCategoryInList(category, PEMBINA_ALLOWED_CATEGORIES)) {
      return { ok: true };
    }
    return {
      ok: false,
      error:
        'Pembina ekstrakurikuler hanya dapat menggunakan kategori Ekstrakurikuler atau Kegiatan Sekolah. Untuk prestasi siswa, silakan laporkan melalui aplikasi SIMAK DOSMAN.',
    };
  }
  if (isCategoryInList(category, EXTRA_ALLOWED_CATEGORIES)) {
    return { ok: true };
  }
  return {
    ok: false,
    error:
      'Konten pengelola ekstrakurikuler hanya menggunakan kategori Ekstrakurikuler. Kategori Kegiatan Sekolah khusus untuk Guru, Admin, OSIS, dan MPK.',
  };
}
