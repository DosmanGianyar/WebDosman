import {
  extractPeriodSortKey,
  normalizePeriodLabel,
  suggestNextPeriodLabel,
} from './studentOrg';

export interface OrgMember {
  id: string;
  roleTitle: string;
  name: string;
  nip: string;
  photoUrl: string;
  detail: string;
  link?: string;
}

export interface OrgStructurePeriodArchive {
  id: string;
  academicYear: string;
  archivedAt: string;
  title: string;
  subtitle: string;
  principal: OrgMember;
  vicePrincipals: OrgMember[];
  supportUnits: OrgMember[];
  studentsUnit: OrgMember;
}

export interface OrgStructureData {
  title: string;
  subtitle: string;
  academicYear: string;
  principal: OrgMember;
  vicePrincipals: OrgMember[];
  supportUnits: OrgMember[];
  studentsUnit: OrgMember;
  archives?: OrgStructurePeriodArchive[];
}

export const DEFAULT_ORG_STRUCTURE: OrgStructureData = {
  title: 'Struktur Organisasi Sekolah',
  subtitle: 'SMA Negeri 1 Gianyar • Widya Wahana Bhakti',
  academicYear: 'Tahun Pelajaran 2025/2026',
  principal: {
    id: 'kepsek',
    roleTitle: 'Kepala Sekolah',
    name: 'I Wayan Sudra Astra, S.Pd., M.Pd',
    nip: 'NIP. 19710415 199703 1 007',
    photoUrl: '/images/struktur/kepsek.webp?v=2',
    detail: 'Pimpinan tertinggi satuan pendidikan SMA Negeri 1 Gianyar.',
  },
  vicePrincipals: [
    {
      id: 'waka-kurikulum',
      roleTitle: 'Waka Kurikulum',
      name: 'I Gusti Nyoman Susanta, S.Pd',
      nip: 'NIP. 19670627 199002 1 001',
      photoUrl: '/images/struktur/waka-kurikulum.webp',
      detail: 'Pengelolaan kurikulum, pembelajaran, asesmen, dan jadwal akademik.',
    },
    {
      id: 'waka-kesiswaan',
      roleTitle: 'Waka Kesiswaan',
      name: 'Kadek Raka Asmara, S.Pd',
      nip: 'NIP. 19830414 200604 1 006',
      photoUrl: '/images/struktur/waka-kesiswaan.webp',
      detail: 'Pembinaan OSIS, ekstrakurikuler, karakter, dan prestasi peserta didik.',
    },
    {
      id: 'waka-humas',
      roleTitle: 'Waka Humas',
      name: 'Drs. I Ketut Reta, M.Pd',
      nip: 'NIP. 19680623 199303 1 008',
      photoUrl: '/images/struktur/waka-humas.webp',
      detail: 'Hubungan masyarakat, kemitraan komite sekolah, dan publikasi.',
    },
    {
      id: 'waka-sarpras',
      roleTitle: 'Waka Sarpras',
      name: 'I Wayan Sumartika, S.Pd',
      nip: 'NIP. 19950502 201903 1 005',
      photoUrl: '/images/struktur/waka-sarpras.webp',
      detail: 'Pengelolaan sarana prasarana, laboratorium, dan inventaris sekolah.',
    },
  ],
  supportUnits: [
    {
      id: 'koordinator-bk',
      roleTitle: 'Koordinator BK',
      name: 'Drs. Stefanus',
      nip: 'NIP. 19651226 199503 1 002',
      photoUrl: '/images/struktur/koordinator-bk.webp?v=2',
      detail: 'Layanan bimbingan konseling, pengembangan karier, dan pendampingan siswa.',
    },
    {
      id: 'guru-guru',
      roleTitle: 'Guru - Guru',
      name: 'Dewan Pendidik DOSMAN',
      nip: '72 Tenaga Pendidik',
      photoUrl: '/images/struktur/guru.webp',
      detail: 'Bapak dan Ibu Guru SMA Negeri 1 Gianyar lintas mata pelajaran.',
      link: '/halaman/profil-guru',
    },
    {
      id: 'staf-tu',
      roleTitle: 'Staf TU',
      name: 'Tenaga Kependidikan & Tata Usaha',
      nip: '30 Pegawai & Staf',
      photoUrl: '/images/struktur/staf-tu.webp',
      detail: 'Pelayanan administrasi kepegawaian, kesiswaan, dan operasional sekolah.',
      link: '/halaman/profil-pegawai',
    },
  ],
  studentsUnit: {
    id: 'peserta-didik',
    roleTitle: 'Peserta Didik',
    name: 'Siswa SMA Negeri 1 Gianyar',
    nip: 'Kelas X, XI, dan XII',
    photoUrl: '/images/struktur/peserta-didik.webp',
    detail: 'Seluruh peserta didik SMA Negeri 1 Gianyar yang aktif dalam akademik dan ekstrakurikuler.',
  },
};

function sanitizeMember(raw: unknown, fallback: OrgMember): OrgMember {
  if (!raw || typeof raw !== 'object') return { ...fallback };
  const obj = raw as Record<string, unknown>;
  return {
    id: typeof obj.id === 'string' && obj.id.trim() ? obj.id.trim() : fallback.id,
    roleTitle:
      typeof obj.roleTitle === 'string' ? obj.roleTitle.trim() : fallback.roleTitle,
    name: typeof obj.name === 'string' ? obj.name.trim() : fallback.name,
    nip: typeof obj.nip === 'string' ? obj.nip.trim() : fallback.nip,
    photoUrl:
      typeof obj.photoUrl === 'string' && obj.photoUrl.trim()
        ? obj.photoUrl.trim()
        : fallback.photoUrl,
    detail: typeof obj.detail === 'string' ? obj.detail.trim() : fallback.detail,
    link: typeof obj.link === 'string' ? obj.link.trim() : fallback.link || '',
  };
}

export function parseOrgStructure(rawJson?: string | null): OrgStructureData {
  if (!rawJson || !rawJson.trim()) {
    return structuredClone(DEFAULT_ORG_STRUCTURE);
  }
  try {
    const parsed = JSON.parse(rawJson) as Partial<OrgStructureData>;
    const vicePrincipals = Array.isArray(parsed.vicePrincipals)
      ? parsed.vicePrincipals.map((item, idx) =>
          sanitizeMember(
            item,
            DEFAULT_ORG_STRUCTURE.vicePrincipals[idx] || {
              id: `waka-${idx + 1}`,
              roleTitle: 'Wakil Kepala Sekolah',
              name: '',
              nip: '',
              photoUrl: '/images/logo-dosman.webp?v=2',
              detail: '',
            }
          )
        )
      : structuredClone(DEFAULT_ORG_STRUCTURE.vicePrincipals);

    const supportUnits = Array.isArray(parsed.supportUnits)
      ? parsed.supportUnits.map((item, idx) =>
          sanitizeMember(
            item,
            DEFAULT_ORG_STRUCTURE.supportUnits[idx] || {
              id: `unit-${idx + 1}`,
              roleTitle: 'Unit Pendukung',
              name: '',
              nip: '',
              photoUrl: '/images/logo-dosman.webp?v=2',
              detail: '',
            }
          )
        )
      : structuredClone(DEFAULT_ORG_STRUCTURE.supportUnits);

    return {
      title:
        typeof parsed.title === 'string' && parsed.title.trim()
          ? parsed.title.trim()
          : DEFAULT_ORG_STRUCTURE.title,
      subtitle:
        typeof parsed.subtitle === 'string' && parsed.subtitle.trim()
          ? parsed.subtitle.trim()
          : DEFAULT_ORG_STRUCTURE.subtitle,
      academicYear:
        typeof parsed.academicYear === 'string' && parsed.academicYear.trim()
          ? parsed.academicYear.trim()
          : DEFAULT_ORG_STRUCTURE.academicYear,
      principal: sanitizeMember(parsed.principal, DEFAULT_ORG_STRUCTURE.principal),
      vicePrincipals,
      supportUnits,
      studentsUnit: sanitizeMember(parsed.studentsUnit, DEFAULT_ORG_STRUCTURE.studentsUnit),
      archives: sanitizeSchoolArchives(parsed.archives),
    };
  } catch {
    return structuredClone(DEFAULT_ORG_STRUCTURE);
  }
}

function makeSchoolPeriodId(academicYear: string): string {
  const slug = academicYear
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return slug ? `school-${slug}` : `school-${Date.now()}`;
}

export function suggestNextAcademicYear(currentYear: string): string {
  return suggestNextPeriodLabel(currentYear, 'Tahun Pelajaran');
}

export function createSchoolOrgArchiveEntry(current: OrgStructureData): OrgStructurePeriodArchive {
  const cleanYear = String(current.academicYear || '').trim() || 'Periode Sebelumnya';
  return {
    id: makeSchoolPeriodId(cleanYear),
    academicYear: cleanYear,
    archivedAt: new Date().toISOString(),
    title: current.title,
    subtitle: current.subtitle,
    principal: structuredClone(current.principal),
    vicePrincipals: structuredClone(current.vicePrincipals),
    supportUnits: structuredClone(current.supportUnits),
    studentsUnit: structuredClone(current.studentsUnit),
  };
}

export function sortSchoolOrgArchives(
  archives: OrgStructurePeriodArchive[]
): OrgStructurePeriodArchive[] {
  return [...archives].sort((a, b) => {
    const keyDiff = extractPeriodSortKey(b.academicYear) - extractPeriodSortKey(a.academicYear);
    if (keyDiff !== 0) return keyDiff;
    return String(b.archivedAt || '').localeCompare(String(a.archivedAt || ''));
  });
}

export function upsertSchoolOrgArchive(
  archives: OrgStructurePeriodArchive[],
  entry: OrgStructurePeriodArchive
): OrgStructurePeriodArchive[] {
  const targetKey = entry.academicYear.trim().toLowerCase();
  const next = archives.filter(
    (a) => a.academicYear.trim().toLowerCase() !== targetKey && a.id !== entry.id
  );
  next.push(entry);
  return sortSchoolOrgArchives(next);
}

export function startNewSchoolOrgPeriod(
  current: OrgStructureData,
  newAcademicYearRaw: string
): OrgStructureData {
  const nextYear =
    normalizePeriodLabel(newAcademicYearRaw, 'Tahun Pelajaran') ||
    suggestNextAcademicYear(current.academicYear);
  const existingArchives = Array.isArray(current.archives) ? [...current.archives] : [];
  const nextArchives = upsertSchoolOrgArchive(
    existingArchives,
    createSchoolOrgArchiveEntry(current)
  ).filter((a) => a.academicYear.trim().toLowerCase() !== nextYear.trim().toLowerCase());

  return {
    ...structuredClone(current),
    academicYear: nextYear,
    archives: nextArchives,
  };
}

export function activateArchivedSchoolOrgPeriod(
  current: OrgStructureData,
  archiveId: string
): OrgStructureData {
  const existingArchives = Array.isArray(current.archives) ? [...current.archives] : [];
  const target = existingArchives.find((a) => a.id === archiveId);
  if (!target) return current;

  const nextArchives = upsertSchoolOrgArchive(
    existingArchives.filter((a) => a.id !== archiveId),
    createSchoolOrgArchiveEntry(current)
  ).filter((a) => a.academicYear.trim().toLowerCase() !== target.academicYear.trim().toLowerCase());

  return {
    title: target.title || current.title,
    subtitle: target.subtitle || current.subtitle,
    academicYear: target.academicYear,
    principal: structuredClone(target.principal),
    vicePrincipals: structuredClone(target.vicePrincipals),
    supportUnits: structuredClone(target.supportUnits),
    studentsUnit: structuredClone(target.studentsUnit),
    archives: nextArchives,
  };
}

export function preserveSchoolOrgArchivesOnSave(
  previous: OrgStructureData | null,
  incoming: OrgStructureData
): OrgStructureData {
  const incomingKey = String(incoming.academicYear || '').trim().toLowerCase();
  let merged: OrgStructurePeriodArchive[] = [];

  if (previous && Array.isArray(previous.archives)) {
    for (const prevArch of previous.archives) {
      if (prevArch.academicYear.trim().toLowerCase() === incomingKey) continue;
      merged = upsertSchoolOrgArchive(merged, prevArch);
    }
  }

  if (Array.isArray(incoming.archives)) {
    for (const incArch of incoming.archives) {
      if (incArch.academicYear.trim().toLowerCase() === incomingKey) continue;
      merged = upsertSchoolOrgArchive(merged, incArch);
    }
  }

  if (previous) {
    const prevKey = String(previous.academicYear || '').trim().toLowerCase();
    if (
      prevKey &&
      prevKey !== incomingKey &&
      Boolean(previous.principal?.name?.trim()) &&
      !merged.some((a) => a.academicYear.trim().toLowerCase() === prevKey)
    ) {
      merged = upsertSchoolOrgArchive(merged, createSchoolOrgArchiveEntry(previous));
    }
  }

  return {
    ...incoming,
    archives: merged,
  };
}

function sanitizeSchoolArchives(rawArchives: unknown): OrgStructurePeriodArchive[] {
  if (!Array.isArray(rawArchives)) return [];
  let list: OrgStructurePeriodArchive[] = [];
  for (const raw of rawArchives) {
    if (!raw || typeof raw !== 'object') continue;
    const item = raw as Partial<OrgStructurePeriodArchive>;
    const academicYear = typeof item.academicYear === 'string' ? item.academicYear.trim() : '';
    if (!academicYear) continue;
    const vicePrincipals = Array.isArray(item.vicePrincipals)
      ? item.vicePrincipals.map((vp, idx) =>
          sanitizeMember(vp, DEFAULT_ORG_STRUCTURE.vicePrincipals[idx] || DEFAULT_ORG_STRUCTURE.vicePrincipals[0])
        )
      : structuredClone(DEFAULT_ORG_STRUCTURE.vicePrincipals);
    const supportUnits = Array.isArray(item.supportUnits)
      ? item.supportUnits.map((su, idx) =>
          sanitizeMember(su, DEFAULT_ORG_STRUCTURE.supportUnits[idx] || DEFAULT_ORG_STRUCTURE.supportUnits[0])
        )
      : structuredClone(DEFAULT_ORG_STRUCTURE.supportUnits);

    const entry: OrgStructurePeriodArchive = {
      id:
        typeof item.id === 'string' && item.id.trim()
          ? item.id.trim()
          : makeSchoolPeriodId(academicYear),
      academicYear,
      archivedAt:
        typeof item.archivedAt === 'string' && item.archivedAt.trim()
          ? item.archivedAt
          : new Date().toISOString(),
      title:
        typeof item.title === 'string' && item.title.trim()
          ? item.title.trim()
          : DEFAULT_ORG_STRUCTURE.title,
      subtitle:
        typeof item.subtitle === 'string' && item.subtitle.trim()
          ? item.subtitle.trim()
          : DEFAULT_ORG_STRUCTURE.subtitle,
      principal: sanitizeMember(item.principal, DEFAULT_ORG_STRUCTURE.principal),
      vicePrincipals,
      supportUnits,
      studentsUnit: sanitizeMember(item.studentsUnit, DEFAULT_ORG_STRUCTURE.studentsUnit),
    };
    list = upsertSchoolOrgArchive(list, entry);
  }
  return list;
}
