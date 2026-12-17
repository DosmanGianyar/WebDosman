import type { DuplicateWarningInfo } from './tracerDuplicates';

export type AlumniType = 'lulus' | 'pindah';
export type AlumniActivityStatus =
  | 'kuliah'
  | 'bekerja'
  | 'wirausaha'
  | 'kuliah_bekerja'
  | 'lainnya';
export type TracerModerationStatus = 'pending' | 'verified' | 'rejected';
export type DomicileRegion = 'Bali' | 'Luar Bali' | 'Luar Negeri';

export interface AlumniEducationRecord {
  id: string;
  level: string;
  institution: string;
  major: string;
  admissionPath: string;
  entryYear: number | null;
  graduationYear: number | null;
  isGraduated: boolean;
}

export interface AlumniTracerRecordLike {
  id: number;
  fullName: string;
  alumniType: string;
  graduationYear: number;
  entryYear: number | null;
  lastClass: string;
  nisn: string;
  phone: string;
  email: string;
  photoUrl: string;
  currentStatus: string;
  institutionName: string;
  majorOrRole: string;
  educationLevel: string;
  admissionPath: string;
  workSector: string;
  workInstitution?: string | null;
  workRole?: string | null;
  educationHistoryJson?: string | null;
  domicileRegion: string;
  domicileCity: string;
  schoolRating: number;
  testimonial: string;
  suggestion: string;
  showInDirectory: boolean;
  status: string;
  reviewNote: string;
  reviewedBy: string;
  reviewedAt: Date | string | null;
  editCode?: string | null;
  source: string;
  createdAt: Date | string;
  updatedAt: Date | string;
}

/** Data alumni yang aman ditampilkan ke publik (tanpa kontak & data sensitif). */
export interface PublicAlumniDTO {
  id: number;
  fullName: string;
  alumniType: AlumniType;
  graduationYear: number;
  entryYear: number | null;
  lastClass: string;
  photoUrl: string;
  currentStatus: AlumniActivityStatus;
  institutionName: string;
  majorOrRole: string;
  educationLevel: string;
  admissionPath: string;
  workSector: string;
  workInstitution: string;
  workRole: string;
  educationHistory: AlumniEducationRecord[];
  domicileRegion: DomicileRegion;
  domicileCity: string;
  schoolRating: number;
  testimonial: string;
  createdAt: string;
}

/** Data alumni lengkap untuk Panel Admin/BK (tanpa editTokenHash). */
export interface AdminAlumniDTO extends PublicAlumniDTO {
  nisn: string;
  phone: string;
  email: string;
  suggestion: string;
  showInDirectory: boolean;
  status: TracerModerationStatus;
  reviewNote: string;
  reviewedBy: string;
  reviewedAt: string | null;
  editCode: string;
  hasEditCode: boolean;
  source: string;
  updatedAt: string;
  duplicateWarning?: DuplicateWarningInfo | null;
}

export interface TracerStatsSummary {
  totalVerified: number;
  totalLulus: number;
  totalPindah: number;
  byStatus: Record<AlumniActivityStatus, number>;
  byRegion: Array<{ region: DomicileRegion; count: number }>;
  topInstitutions: Array<{ name: string; count: number }>;
  topSectors: Array<{ name: string; count: number }>;
  avgRating: number;
  years: Array<{ year: number; count: number }>;
}

export const MIN_GRADUATION_YEAR = 1964;

export const ALUMNI_TYPE_OPTIONS: Array<{
  value: AlumniType;
  label: string;
  hint: string;
}> = [
  {
    value: 'lulus',
    label: 'Lulusan SMAN 1 Gianyar',
    hint: 'Tamat / lulus dari DOSMAN (termasuk siswa pindahan masuk yang lulus di DOSMAN).',
  },
  {
    value: 'pindah',
    label: 'Pernah Bersekolah / Pindah Keluar',
    hint: 'Sempat bersekolah di DOSMAN lalu pindah ke sekolah lain sebelum lulus.',
  },
];

export const ALUMNI_STATUS_OPTIONS: Array<{
  value: AlumniActivityStatus;
  label: string;
  shortLabel: string;
  description: string;
}> = [
  {
    value: 'kuliah',
    label: 'Kuliah / Studi Lanjut',
    shortLabel: 'Kuliah',
    description: 'PTN, PTS, Sekolah Kedinasan, Vokasi, atau Kampus Luar Negeri.',
  },
  {
    value: 'bekerja',
    label: 'Bekerja',
    shortLabel: 'Bekerja',
    description: 'ASN/TNI/Polri, BUMN, Perusahaan Swasta, Pendidikan, Kesehatan, dll.',
  },
  {
    value: 'wirausaha',
    label: 'Wirausaha / Usaha Mandiri',
    shortLabel: 'Wirausaha',
    description: 'Memiliki bisnis, UMKM, freelancer profesional, atau pekerja kreatif.',
  },
  {
    value: 'kuliah_bekerja',
    label: 'Kuliah sambil Bekerja',
    shortLabel: 'Kuliah & Kerja',
    description: 'Menjalani studi lanjut sekaligus bekerja atau magang berbayar.',
  },
  {
    value: 'lainnya',
    label: 'Persiapan Tes / Gap Year / Lainnya',
    shortLabel: 'Lainnya',
    description: 'Persiapan UTBK/Kedinasan/CPNS, mencari kerja, kursus, atau kegiatan lain.',
  },
];

export const EDUCATION_LEVEL_OPTIONS = [
  'S1 / Sarjana',
  'D4 / Sarjana Terapan',
  'D3 / Diploma 3',
  'D2 / Diploma 2',
  'D1 / Diploma 1',
  'S2 / Magister',
  'S3 / Doktor',
  'Profesi (Dokter/Ners/PPG/dll)',
  'Sekolah Kedinasan',
  'Kursus / Sertifikasi',
];

export const ADMISSION_PATH_OPTIONS = [
  'SNBP',
  'SNBT',
  'Mandiri PTN',
  'Sekolah Kedinasan',
  'PTS / Swasta',
  'Beasiswa (KIP-K / BIM / LPDP / dll)',
  'Kampus Luar Negeri',
  'Lainnya',
];

export const WORK_SECTOR_OPTIONS = [
  'ASN / PNS / PPPK',
  'TNI / Polri',
  'BUMN / BUMD',
  'Swasta / Korporasi',
  'Teknologi & IT',
  'Kesehatan / Medis',
  'Pendidikan / Akademisi',
  'Pariwisata & Perhotelan',
  'Perbankan & Keuangan',
  'Hukum & Pemerintahan',
  'Industri Kreatif & Media',
  'Wirausaha / UMKM',
  'Lainnya',
];

export const DOMICILE_REGION_OPTIONS: DomicileRegion[] = [
  'Bali',
  'Luar Bali',
  'Luar Negeri',
];

export function getStatusLabel(status: string): string {
  const found = ALUMNI_STATUS_OPTIONS.find((item) => item.value === status);
  return found ? found.label : 'Lainnya';
}

export function getStatusShortLabel(status: string): string {
  const found = ALUMNI_STATUS_OPTIONS.find((item) => item.value === status);
  return found ? found.shortLabel : 'Lainnya';
}

export function normalizeAlumniType(raw: unknown): AlumniType {
  return String(raw || '').trim().toLowerCase() === 'pindah' ? 'pindah' : 'lulus';
}

export function normalizeActivityStatus(raw: unknown): AlumniActivityStatus {
  const val = String(raw || '').trim().toLowerCase();
  if (
    val === 'kuliah' ||
    val === 'bekerja' ||
    val === 'wirausaha' ||
    val === 'kuliah_bekerja' ||
    val === 'lainnya'
  ) {
    return val;
  }
  return 'lainnya';
}

export function normalizeModerationStatus(raw: unknown): TracerModerationStatus {
  const val = String(raw || '').trim().toLowerCase();
  if (val === 'verified' || val === 'rejected' || val === 'pending') {
    return val;
  }
  return 'pending';
}

export function normalizeDomicileRegion(raw: unknown): DomicileRegion {
  const val = String(raw || '').trim().toLowerCase();
  if (val === 'luar bali') return 'Luar Bali';
  if (val === 'luar negeri') return 'Luar Negeri';
  return 'Bali';
}

export function normalizePhone(raw: unknown): string {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return '';
  const hasPlus = trimmed.startsWith('+');
  const digits = trimmed.replace(/\D/g, '');
  if (!digits) return '';
  return hasPlus ? `+${digits}` : digits;
}

export function toWhatsappUrl(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('0')) return `https://wa.me/62${digits.slice(1)}`;
  return `https://wa.me/${digits}`;
}

export function isSafeAlumniPhotoUrl(raw: unknown): boolean {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return true;
  return trimmed.startsWith('/uploads/') && !trimmed.includes('..');
}

export function sanitizeEducationHistory(raw: unknown): AlumniEducationRecord[] {
  let list: unknown[] = [];
  if (Array.isArray(raw)) {
    list = raw;
  } else if (typeof raw === 'string' && raw.trim()) {
    try {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) list = parsed;
    } catch {
      list = [];
    }
  }
  const maxYear = new Date().getFullYear() + 10;
  const cleaned: AlumniEducationRecord[] = [];
  for (let i = 0; i < list.length && cleaned.length < 10; i++) {
    const item = list[i];
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    const institution = String(obj.institution || '').replace(/\s+/g, ' ').trim().slice(0, 140);
    if (!institution) continue;
    const level = String(obj.level || 'S1 / Sarjana').trim().slice(0, 60) || 'S1 / Sarjana';
    const major = String(obj.major || '').replace(/\s+/g, ' ').trim().slice(0, 140);
    const admissionPath = String(obj.admissionPath || '').trim().slice(0, 80);
    const rawEntry = obj.entryYear !== undefined && obj.entryYear !== null && String(obj.entryYear).trim() !== ''
      ? Number(obj.entryYear)
      : null;
    const entryYear =
      rawEntry !== null && Number.isInteger(rawEntry) && rawEntry >= MIN_GRADUATION_YEAR && rawEntry <= maxYear
        ? rawEntry
        : null;
    const rawGrad =
      obj.graduationYear !== undefined && obj.graduationYear !== null && String(obj.graduationYear).trim() !== ''
        ? Number(obj.graduationYear)
        : null;
    const graduationYear =
      rawGrad !== null && Number.isInteger(rawGrad) && rawGrad >= MIN_GRADUATION_YEAR && rawGrad <= maxYear
        ? rawGrad
        : null;
    const isGraduated = obj.isGraduated !== undefined ? Boolean(obj.isGraduated) : Boolean(graduationYear);
    const id = String(obj.id || `edu-${i + 1}`).trim().slice(0, 40) || `edu-${i + 1}`;
    cleaned.push({
      id,
      level,
      institution,
      major,
      admissionPath,
      entryYear,
      graduationYear: isGraduated ? graduationYear : null,
      isGraduated,
    });
  }
  return cleaned;
}

export function parseEducationHistory(rawJson?: string | null): AlumniEducationRecord[] {
  return sanitizeEducationHistory(rawJson);
}

export function serializeEducationHistory(raw: unknown): string {
  const cleaned = sanitizeEducationHistory(raw);
  return cleaned.length > 0 ? JSON.stringify(cleaned) : '';
}

export function getEducationShortLevel(level: string): string {
  const s = String(level || '').trim();
  if (!s) return 'Kuliah';
  const beforeSlash = s.split('/')[0]?.trim();
  return beforeSlash || s;
}

export function formatEducationHistorySummary(list: AlumniEducationRecord[]): string {
  return list
    .map((e) => {
      const statusText = e.isGraduated
        ? e.graduationYear
          ? `Lulus ${e.graduationYear}`
          : 'Lulus'
        : 'Sedang Kuliah';
      const detail = [e.major, statusText].filter(Boolean).join(', ');
      return `${e.level} - ${e.institution}${detail ? ` (${detail})` : ''}`;
    })
    .join('; ');
}

function toIsoString(val: Date | string | null | undefined): string {
  if (!val) return '';
  if (val instanceof Date) return val.toISOString();
  return String(val);
}

/** Menghasilkan DTO publik tanpa informasi kontak/pribadi. */
export function toPublicAlumniDTO(row: AlumniTracerRecordLike): PublicAlumniDTO {
  return {
    id: row.id,
    fullName: row.fullName,
    alumniType: normalizeAlumniType(row.alumniType),
    graduationYear: row.graduationYear,
    entryYear: row.entryYear ?? null,
    lastClass: row.lastClass || '',
    photoUrl: isSafeAlumniPhotoUrl(row.photoUrl) ? row.photoUrl || '' : '',
    currentStatus: normalizeActivityStatus(row.currentStatus),
    institutionName: row.institutionName || '',
    majorOrRole: row.majorOrRole || '',
    educationLevel: row.educationLevel || '',
    admissionPath: row.admissionPath || '',
    workSector: row.workSector || '',
    workInstitution: row.workInstitution || '',
    workRole: row.workRole || '',
    educationHistory: parseEducationHistory(row.educationHistoryJson),
    domicileRegion: normalizeDomicileRegion(row.domicileRegion),
    domicileCity: row.domicileCity || '',
    schoolRating: Math.min(5, Math.max(1, Math.round(Number(row.schoolRating) || 5))),
    testimonial: row.testimonial || '',
    createdAt: toIsoString(row.createdAt),
  };
}

/** Menghasilkan DTO lengkap untuk Admin/BK (tanpa token hash & kode disamarkan secara default). */
export function toAdminAlumniDTO(
  row: AlumniTracerRecordLike,
  options?: { includeEditCode?: boolean }
): AdminAlumniDTO {
  const rawCode = String(row.editCode || '').trim();
  return {
    ...toPublicAlumniDTO(row),
    nisn: row.nisn || '',
    phone: row.phone || '',
    email: row.email || '',
    suggestion: row.suggestion || '',
    showInDirectory: Boolean(row.showInDirectory),
    status: normalizeModerationStatus(row.status),
    reviewNote: row.reviewNote || '',
    reviewedBy: row.reviewedBy || '',
    reviewedAt: row.reviewedAt ? toIsoString(row.reviewedAt) : null,
    editCode: options?.includeEditCode ? rawCode : '',
    hasEditCode: rawCode.length > 0,
    source: row.source || 'form',
    updatedAt: toIsoString(row.updatedAt),
  };
}

export interface ValidatedTracerPayload {
  fullName: string;
  alumniType: AlumniType;
  graduationYear: number;
  entryYear: number | null;
  lastClass: string;
  nisn: string;
  phone: string;
  email: string;
  photoUrl: string;
  currentStatus: AlumniActivityStatus;
  institutionName: string;
  majorOrRole: string;
  educationLevel: string;
  admissionPath: string;
  workSector: string;
  workInstitution: string;
  workRole: string;
  educationHistoryJson: string;
  domicileRegion: DomicileRegion;
  domicileCity: string;
  schoolRating: number;
  testimonial: string;
  suggestion: string;
  showInDirectory: boolean;
}

export function validateTracerPayload(
  rawBody: Record<string, unknown>,
  options: { isAdmin?: boolean } = {}
): { ok: true; data: ValidatedTracerPayload } | { ok: false; error: string } {
  const maxYear = new Date().getFullYear() + 1;
  const fullName = String(rawBody.fullName || '').replace(/\s+/g, ' ').trim();
  if (fullName.length < 2 || fullName.length > 120) {
    return { ok: false, error: 'Nama lengkap wajib diisi (2–120 karakter).' };
  }

  const alumniType = normalizeAlumniType(rawBody.alumniType);
  const graduationYear = Math.round(Number(rawBody.graduationYear));
  if (
    !Number.isInteger(graduationYear) ||
    graduationYear < MIN_GRADUATION_YEAR ||
    graduationYear > maxYear
  ) {
    return {
      ok: false,
      error: `Tahun lulus/angkatan harus di antara ${MIN_GRADUATION_YEAR} dan ${maxYear}.`,
    };
  }

  let entryYear: number | null = null;
  if (
    rawBody.entryYear !== undefined &&
    rawBody.entryYear !== null &&
    String(rawBody.entryYear).trim() !== ''
  ) {
    const parsedEntry = Math.round(Number(rawBody.entryYear));
    if (
      !Number.isInteger(parsedEntry) ||
      parsedEntry < MIN_GRADUATION_YEAR - 4 ||
      parsedEntry > graduationYear
    ) {
      return {
        ok: false,
        error: 'Tahun masuk sekolah tidak valid atau melebihi tahun lulus.',
      };
    }
    entryYear = parsedEntry;
  }

  const lastClass = String(rawBody.lastClass || '').trim().slice(0, 60);
  const nisn = String(rawBody.nisn || '').replace(/\D/g, '').slice(0, 20);
  const phone = normalizePhone(rawBody.phone).slice(0, 25);
  if (!options.isAdmin && phone.replace(/\D/g, '').length < 8) {
    return {
      ok: false,
      error: 'Nomor WhatsApp wajib diisi minimal 8 digit (hanya untuk verifikasi internal, tidak ditampilkan ke publik).',
    };
  }

  const email = String(rawBody.email || '').trim().slice(0, 120);
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { ok: false, error: 'Format alamat email tidak valid.' };
  }

  const photoUrl = String(rawBody.photoUrl || '').trim().slice(0, 255);
  if (!isSafeAlumniPhotoUrl(photoUrl)) {
    return { ok: false, error: 'URL foto harus berasal dari unggahan resmi website.' };
  }

  const currentStatus = normalizeActivityStatus(rawBody.currentStatus);
  const institutionName = String(rawBody.institutionName || '').replace(/\s+/g, ' ').trim().slice(0, 160);
  const majorOrRole = String(rawBody.majorOrRole || '').replace(/\s+/g, ' ').trim().slice(0, 160);
  const educationLevel = String(rawBody.educationLevel || '').trim().slice(0, 80);
  const admissionPath = String(rawBody.admissionPath || '').trim().slice(0, 80);
  const workSector = String(rawBody.workSector || '').trim().slice(0, 80);
  const workInstitution =
    currentStatus === 'kuliah_bekerja'
      ? String(rawBody.workInstitution || '').replace(/\s+/g, ' ').trim().slice(0, 160)
      : '';
  const workRole =
    currentStatus === 'kuliah_bekerja'
      ? String(rawBody.workRole || '').replace(/\s+/g, ' ').trim().slice(0, 160)
      : '';
  const educationHistoryJson = serializeEducationHistory(
    rawBody.educationHistory !== undefined ? rawBody.educationHistory : rawBody.educationHistoryJson
  );
  const domicileRegion = normalizeDomicileRegion(rawBody.domicileRegion);
  const domicileCity = String(rawBody.domicileCity || '').replace(/\s+/g, ' ').trim().slice(0, 100);

  if (currentStatus === 'kuliah' || currentStatus === 'kuliah_bekerja') {
    if (!institutionName) {
      return { ok: false, error: 'Nama perguruan tinggi/kampus wajib diisi.' };
    }
    if (currentStatus === 'kuliah_bekerja' && !workInstitution && !options.isAdmin) {
      return { ok: false, error: 'Nama perusahaan / instansi tempat bekerja wajib diisi.' };
    }
  } else if (currentStatus === 'bekerja') {
    if (!institutionName) {
      return { ok: false, error: 'Nama instansi/perusahaan tempat bekerja wajib diisi.' };
    }
  } else if (currentStatus === 'wirausaha') {
    if (!institutionName) {
      return { ok: false, error: 'Nama usaha atau bidang wirausaha wajib diisi.' };
    }
  }

  const rawRating = Number(rawBody.schoolRating ?? 5);
  const schoolRating = Number.isFinite(rawRating)
    ? Math.min(5, Math.max(1, Math.round(rawRating)))
    : 5;

  const testimonial = String(rawBody.testimonial || '').trim().slice(0, 1000);
  const suggestion = String(rawBody.suggestion || '').trim().slice(0, 1000);
  const showInDirectory = rawBody.showInDirectory !== false;

  return {
    ok: true,
    data: {
      fullName,
      alumniType,
      graduationYear,
      entryYear,
      lastClass,
      nisn,
      phone,
      email,
      photoUrl,
      currentStatus,
      institutionName,
      majorOrRole,
      educationLevel,
      admissionPath,
      workSector,
      workInstitution,
      workRole,
      educationHistoryJson,
      domicileRegion,
      domicileCity,
      schoolRating,
      testimonial,
      suggestion,
      showInDirectory,
    },
  };
}

/**
 * Menghitung ringkasan statistik Tracer Study dari daftar alumni terverifikasi.
 * Daftar `years` selalu dihitung dari keseluruhan `verifiedRows` agar filter tahun tetap lengkap.
 */
export function buildTracerStats(
  verifiedRows: AlumniTracerRecordLike[],
  filterYear?: number | null
): TracerStatsSummary {
  const yearMap = new Map<number, number>();
  for (const row of verifiedRows) {
    yearMap.set(row.graduationYear, (yearMap.get(row.graduationYear) || 0) + 1);
  }
  const years = Array.from(yearMap.entries())
    .map(([year, count]) => ({ year, count }))
    .sort((a, b) => b.year - a.year);

  const scoped =
    filterYear && Number.isInteger(filterYear)
      ? verifiedRows.filter((row) => row.graduationYear === filterYear)
      : verifiedRows;

  const byStatus: Record<AlumniActivityStatus, number> = {
    kuliah: 0,
    bekerja: 0,
    wirausaha: 0,
    kuliah_bekerja: 0,
    lainnya: 0,
  };

  const regionCount: Record<DomicileRegion, number> = {
    Bali: 0,
    'Luar Bali': 0,
    'Luar Negeri': 0,
  };

  const institutionMap = new Map<string, { label: string; count: number }>();
  const sectorMap = new Map<string, { label: string; count: number }>();

  let totalLulus = 0;
  let totalPindah = 0;
  let ratingSum = 0;

  for (const row of scoped) {
    if (normalizeAlumniType(row.alumniType) === 'pindah') {
      totalPindah += 1;
    } else {
      totalLulus += 1;
    }

    const act = normalizeActivityStatus(row.currentStatus);
    byStatus[act] += 1;

    const reg = normalizeDomicileRegion(row.domicileRegion);
    regionCount[reg] += 1;

    ratingSum += Math.min(5, Math.max(1, Number(row.schoolRating) || 5));

    const seenCampusKeysForRow = new Set<string>();
    const addCampus = (rawCampus?: string | null) => {
      const clean = String(rawCampus || '').trim();
      if (!clean) return;
      const key = clean.toLowerCase();
      if (seenCampusKeysForRow.has(key)) return;
      seenCampusKeysForRow.add(key);
      const prev = institutionMap.get(key);
      if (prev) {
        prev.count += 1;
      } else {
        institutionMap.set(key, { label: clean, count: 1 });
      }
    };

    if ((act === 'kuliah' || act === 'kuliah_bekerja') && row.institutionName?.trim()) {
      addCampus(row.institutionName);
    }
    const eduHistory = parseEducationHistory(row.educationHistoryJson);
    for (const edu of eduHistory) {
      addCampus(edu.institution);
    }

    if (
      (act === 'bekerja' || act === 'wirausaha' || act === 'kuliah_bekerja') &&
      row.workSector?.trim()
    ) {
      const clean = row.workSector.trim();
      const key = clean.toLowerCase();
      const prev = sectorMap.get(key);
      if (prev) {
        prev.count += 1;
      } else {
        sectorMap.set(key, { label: clean, count: 1 });
      }
    }
  }

  const topInstitutions = Array.from(institutionMap.values())
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label))
    .slice(0, 10)
    .map((entry) => ({ name: entry.label, count: entry.count }));

  const topSectors = Array.from(sectorMap.values())
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label))
    .slice(0, 8)
    .map((entry) => ({ name: entry.label, count: entry.count }));

  const byRegion: Array<{ region: DomicileRegion; count: number }> = DOMICILE_REGION_OPTIONS.map(
    (region) => ({ region, count: regionCount[region] })
  );

  return {
    totalVerified: scoped.length,
    totalLulus,
    totalPindah,
    byStatus,
    byRegion,
    topInstitutions,
    topSectors,
    avgRating: scoped.length > 0 ? Number((ratingSum / scoped.length).toFixed(1)) : 0,
    years,
  };
}
