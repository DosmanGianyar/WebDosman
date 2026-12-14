import { matchesAnyUnit, parseUnits } from '@/lib/simak';

export type UserRole = 'superadmin' | 'admin_guru' | 'kontributor_siswa';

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
  return 'admin_guru';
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
