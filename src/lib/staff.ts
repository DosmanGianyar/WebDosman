import { prisma } from './prisma';
import { isLocalFallbackMode, readLocalStore, writeLocalStore, type LocalStaffRecord } from './localStore';
import {
  compareStaffDuk,
  parsePositionOrder,
  parseRankGradeOrder,
  resolvePositionOrderValue,
  type StaffCategory,
} from './duk';
import wpSeedRaw from '@/data/wp-seed.json';

export type { StaffCategory };
export type StaffStatus = 'aktif' | 'pensiun' | 'mutasi';
export type StaffSource = 'simak' | 'manual';

export interface StaffProfileDTO {
  id: number;
  name: string;
  category: StaffCategory;
  subject: string;
  servicePeriod: string;
  photoUrl: string;
  status: StaffStatus;
  source: StaffSource;
  simakUserId: string | null;
  simakPhotoKey: string;
  birthYear: number | null;
  sortOrder: number;
  /** Pangkat / golongan ruang, mis. "Pembina (IV/a)". */
  rankGrade: string;
  /** Angka golongan hasil normalisasi 1..17 (0 = tidak diketahui). */
  rankGradeOrder: number;
  /** Status kepegawaian: PNS / PPPK / Guru Tetap / Honorer / dst. */
  employmentStatus: string;
  /** TMT mulai bertugas (ISO string) atau null. */
  tmtDate: string | null;
  /** Jabatan struktural, mis. "Kepala Sekolah". */
  position: string;
  /** Prioritas struktural (1 = Kepala Sekolah, 999 = tanpa jabatan). */
  positionOrder: number;
  retiredAt: string | null;
  lastSyncedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

interface LegacyStaffSeedItem {
  name: string;
  category: StaffCategory;
  photoUrl: string;
  sortOrder: number;
}

function cleanNameFromFilename(url: string): string {
  const file = url.split('/').pop() || '';
  const withoutExt = file.replace(/\.[a-z0-9]+$/i, '');
  // Hilangkan nomor urut depan (mis. "2_Susanta" atau "70_Cok-Ulan") dan akhiran duplikat "-1"
  const stripped = withoutExt
    .replace(/^\d+[_-]+/, '')
    .replace(/-\d+$/, '')
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  return stripped || 'Tenaga Pendidik';
}

export function extractLegacyStaffFromSeed(): LegacyStaffSeedItem[] {
  const seed = wpSeedRaw as { pages?: Array<{ slug: string; content: string }> };
  const pages = seed.pages || [];
  const items: LegacyStaffSeedItem[] = [];

  const targets: Array<{ slug: string; category: StaffCategory }> = [
    { slug: 'profil-guru', category: 'guru' },
    { slug: 'profil-pegawai', category: 'pegawai' },
  ];

  for (const target of targets) {
    const page = pages.find((p) => p.slug === target.slug);
    if (!page?.content) continue;
    const regex = /<img[^>]+src="([^"]+)"/gi;
    let match: RegExpExecArray | null;
    let order = 1;
    const seenUrls = new Set<string>();
    while ((match = regex.exec(page.content)) !== null) {
      const url = match[1].trim();
      if (!url || seenUrls.has(url)) continue;
      seenUrls.add(url);
      items.push({
        name: cleanNameFromFilename(url),
        category: target.category,
        photoUrl: url,
        sortOrder: order++,
      });
    }
  }

  return items;
}

const ACADEMIC_TITLES_REGEX =
  /\b(prof|dr|drs|dra|ir|h|hj|s\s*\.?\s*pd|m\s*\.?\s*pd|s\s*\.?\s*kom|m\s*\.?\s*kom|s\s*\.?\s*si|m\s*\.?\s*si|s\s*\.?\s*ag|m\s*\.?\s*ag|s\s*\.?\s*e|m\s*\.?\s*m|s\s*\.?\s*h|m\s*\.?\s*h|s\s*\.?\s*sn|m\s*\.?\s*sn|s\s*\.?\s*or|s\s*\.?\s*s|m\s*\.?\s*hum|s\s*\.?\s*sos|s\s*\.?\s*psi|m\s*\.?\s*psi|s\s*\.?\s*t|m\s*\.?\s*t|s\s*\.?\s*ak|a\s*\.?\s*md|gr|st|sh|se)\b/gi;

export function normalizeStaffName(name: string): string {
  return name
    .toLowerCase()
    .replace(ACADEMIC_TITLES_REGEX, ' ')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function findBestUnlinkedMatch<
  T extends { id: number; name: string; category: string; simakUserId: string | null }
>(candidates: T[], simakName: string, category: StaffCategory): T | null {
  const normTarget = normalizeStaffName(simakName);
  if (!normTarget) return null;
  const targetTokens = new Set(normTarget.split(' ').filter((t) => t.length >= 2));

  const pool = candidates.filter((c) => !c.simakUserId && c.category === category);
  if (pool.length === 0) return null;

  // 1. Exact normalized match
  const exactMatches = pool.filter((c) => normalizeStaffName(c.name) === normTarget);
  if (exactMatches.length === 1) return exactMatches[0];

  // 2. All tokens of legacy/short name appear inside SIMAK name (unique 1-to-1)
  const tokenMatches = pool.filter((c) => {
    const normCand = normalizeStaffName(c.name);
    if (!normCand) return false;
    const candTokens = normCand.split(' ').filter((t) => t.length >= 2);
    if (candTokens.length === 0) return false;
    if (candTokens.length === 1 && candTokens[0].length < 5) return false;
    return candTokens.every((t) => targetTokens.has(t));
  });

  if (tokenMatches.length === 1) return tokenMatches[0];
  return null;
}

export function parseBirthYear(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null;
  const n = Number(value);
  if (!Number.isInteger(n) || n < 1940 || n > 2029) return null;
  return n;
}

/**
 * Komparator profil staf. Mendelegasikan ke aturan DUK terpusat:
 * kategori → jabatan struktural → golongan → TMT → usia → urutan manual → nama.
 */
export function compareStaffProfiles(
  a: Pick<StaffProfileDTO, 'category' | 'birthYear' | 'name'> &
    Partial<
      Pick<
        StaffProfileDTO,
        'position' | 'positionOrder' | 'rankGrade' | 'rankGradeOrder' | 'tmtDate' | 'sortOrder'
      >
    >,
  b: Pick<StaffProfileDTO, 'category' | 'birthYear' | 'name'> &
    Partial<
      Pick<
        StaffProfileDTO,
        'position' | 'positionOrder' | 'rankGrade' | 'rankGradeOrder' | 'tmtDate' | 'sortOrder'
      >
    >
): number {
  return compareStaffDuk(a, b);
}

function mapPrismaRow(row: {
  id: number;
  name: string;
  category: string;
  subject: string;
  servicePeriod: string;
  photoUrl: string;
  status: string;
  source: string;
  simakUserId: string | null;
  simakPhotoKey: string;
  birthYear: number | null;
  sortOrder: number;
  rankGrade: string;
  rankGradeOrder: number;
  employmentStatus: string;
  tmtDate: Date | null;
  position: string;
  positionOrder: number;
  retiredAt: Date | null;
  lastSyncedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}): StaffProfileDTO {
  const status: StaffStatus =
    row.status === 'pensiun' ? 'pensiun' : row.status === 'mutasi' ? 'mutasi' : 'aktif';
  const category: StaffCategory = row.category === 'pegawai' ? 'pegawai' : 'guru';
  const rankGrade = row.rankGrade || '';

  return {
    id: row.id,
    name: row.name,
    category,
    subject: row.subject || '',
    servicePeriod: row.servicePeriod || '',
    photoUrl: row.photoUrl || '',
    status,
    source: row.source === 'simak' ? 'simak' : 'manual',
    simakUserId: row.simakUserId || null,
    simakPhotoKey: row.simakPhotoKey || '',
    birthYear: row.birthYear ?? null,
    sortOrder: row.sortOrder ?? 0,
    rankGrade,
    rankGradeOrder: row.rankGradeOrder || parseRankGradeOrder(rankGrade),
    employmentStatus: row.employmentStatus || '',
    tmtDate: row.tmtDate ? row.tmtDate.toISOString() : null,
    position: row.position || '',
    positionOrder: resolvePositionOrderValue(row.position, row.positionOrder, category),
    retiredAt: row.retiredAt ? row.retiredAt.toISOString() : null,
    lastSyncedAt: row.lastSyncedAt ? row.lastSyncedAt.toISOString() : null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export async function ensureLegacyStaffSeeded(): Promise<void> {
  if (isLocalFallbackMode()) {
    const store = readLocalStore();
    if (!store.staffProfiles || store.staffProfiles.length === 0) {
      const legacy = extractLegacyStaffFromSeed();
      const now = new Date().toISOString();
      const records: LocalStaffRecord[] = legacy.map((item, idx) => ({
        id: idx + 1,
        name: item.name,
        category: item.category,
        subject: '',
        servicePeriod: '',
        photoUrl: item.photoUrl,
        status: 'aktif',
        source: 'manual',
        simakUserId: null,
        simakPhotoKey: '',
        birthYear: null,
        sortOrder: item.sortOrder,
        rankGrade: '',
        rankGradeOrder: 0,
        employmentStatus: '',
        tmtDate: null,
        position: '',
        positionOrder: parsePositionOrder('', item.category),
        retiredAt: null,
        lastSyncedAt: null,
        createdAt: now,
        updatedAt: now,
      }));
      store.staffProfiles = records;
      store.nextIds.staff = records.length + 1;
      writeLocalStore(store);
    }
    return;
  }

  try {
    const count = await prisma.staffProfile.count();
    if (count > 0) return;

    const legacy = extractLegacyStaffFromSeed();
    if (legacy.length === 0) return;

    await prisma.staffProfile.createMany({
      data: legacy.map((item) => ({
        name: item.name,
        category: item.category,
        subject: '',
        servicePeriod: '',
        photoUrl: item.photoUrl,
        status: 'aktif',
        source: 'manual',
        simakUserId: null,
        simakPhotoKey: '',
        birthYear: null,
        sortOrder: item.sortOrder,
        positionOrder: parsePositionOrder('', item.category),
      })),
    });
  } catch (err) {
    console.warn('ensureLegacyStaffSeeded warning:', err);
  }
}

export async function getStaffProfiles(options?: {
  category?: StaffCategory;
  status?: StaffStatus;
}): Promise<StaffProfileDTO[]> {
  await ensureLegacyStaffSeeded();

  if (isLocalFallbackMode()) {
    const store = readLocalStore();
    let list = [...(store.staffProfiles || [])];
    if (options?.category) {
      list = list.filter((s) => s.category === options.category);
    }
    if (options?.status) {
      list = list.filter((s) => s.status === options.status);
    }
    const normalized: StaffProfileDTO[] = list.map((s) => ({
      ...s,
      birthYear: s.birthYear ?? null,
      rankGrade: s.rankGrade ?? '',
      rankGradeOrder: s.rankGradeOrder ?? 0,
      employmentStatus: s.employmentStatus ?? '',
      tmtDate: s.tmtDate ?? null,
      position: s.position ?? '',
      positionOrder: resolvePositionOrderValue(s.position, s.positionOrder, s.category),
    }));
    normalized.sort(compareStaffProfiles);
    return normalized;
  }

  try {
    const rows = await prisma.staffProfile.findMany({
      where: {
        ...(options?.category ? { category: options.category } : {}),
        ...(options?.status ? { status: options.status } : {}),
      },
    });
    return rows.map(mapPrismaRow).sort(compareStaffProfiles);
  } catch (err) {
    console.warn('getStaffProfiles fallback:', err);
    return [];
  }
}
