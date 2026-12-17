export type StudentOrgType = 'osis' | 'mpk' | 'ekstra';
export type ExecutiveTier = 'ketua' | 'wakil' | 'sekretaris_bendahara';

export interface StudentOrgMember {
  id: string;
  roleTitle: string;
  name: string;
  className: string;
  photoUrl: string;
  tier?: ExecutiveTier;
}

export interface StudentOrgDivisionMember {
  id: string;
  roleTitle: string;
  name: string;
  className: string;
  photoUrl?: string;
}

export interface StudentOrgDivision {
  id: string;
  name: string;
  focus: string;
  advisorName?: string;
  coordinatorName: string;
  coordinatorRole: string;
  coordinatorClass: string;
  coordinatorPhoto: string;
  members: StudentOrgDivisionMember[];
}

export interface StudentOrgWorkProgram {
  id: string;
  title: string;
  schedule?: string;
  description: string;
}

export interface StudentOrgPeriodArchive {
  id: string;
  period: string;
  archivedAt: string;
  title: string;
  subtitle: string;
  description: string;
  logoUrl: string;
  advisors: StudentOrgMember[];
  executives: StudentOrgMember[];
  divisions: StudentOrgDivision[];
  rosterMembers?: StudentOrgMember[];
  workPrograms?: StudentOrgWorkProgram[];
  workProgramPdfUrl?: string;
  workProgramPdfName?: string;
}

export interface StudentOrgData {
  orgType: StudentOrgType;
  title: string;
  subtitle: string;
  period: string;
  description: string;
  logoUrl: string;
  advisors: StudentOrgMember[];
  executives: StudentOrgMember[];
  divisions: StudentOrgDivision[];
  rosterMembers?: StudentOrgMember[];
  workPrograms?: StudentOrgWorkProgram[];
  workProgramPdfUrl?: string;
  workProgramPdfName?: string;
  archives?: StudentOrgPeriodArchive[];
}

export function normalizePeriodLabel(raw: string, prefix = 'Masa Bakti'): string {
  const clean = String(raw || '').trim().replace(/\s+/g, ' ');
  if (!clean) return '';
  if (/^(masa\s+bakti|periode|tahun)\b/i.test(clean)) return clean;
  if (/^\d{4}(\s*[-/]\s*\d{4})?$/.test(clean)) {
    return `${prefix} ${clean.replace(/\s+/g, '')}`;
  }
  return clean;
}

export function extractPeriodSortKey(period: string): number {
  const matches = String(period || '').match(/\d{4}/g);
  if (!matches || matches.length === 0) return 0;
  return Math.max(...matches.map((m) => Number(m) || 0));
}

export function suggestPreviousPeriodLabel(currentPeriod: string, prefix = 'Masa Bakti'): string {
  const clean = String(currentPeriod || '').trim();
  const rangeMatch = clean.match(/(\d{4})\s*[-/]\s*(\d{4})/);
  if (rangeMatch) {
    const startYear = Number(rangeMatch[1]) - 1;
    const endYear = Number(rangeMatch[2]) - 1;
    return `${prefix} ${startYear}/${endYear}`;
  }
  const singleMatch = clean.match(/(\d{4})/);
  if (singleMatch) {
    const prevStart = Number(singleMatch[1]) - 1;
    return `${prefix} ${prevStart}/${prevStart + 1}`;
  }
  const year = new Date().getFullYear() - 1;
  return `${prefix} ${year}/${year + 1}`;
}

export function suggestNextPeriodLabel(currentPeriod: string, prefix = 'Masa Bakti'): string {
  const clean = String(currentPeriod || '').trim();
  const rangeMatch = clean.match(/(\d{4})\s*[-/]\s*(\d{4})/);
  if (rangeMatch) {
    const startYear = Number(rangeMatch[1]) + 1;
    const endYear = Number(rangeMatch[2]) + 1;
    return `${prefix} ${startYear}/${endYear}`;
  }
  const singleMatch = clean.match(/(\d{4})/);
  if (singleMatch) {
    const nextStart = Number(singleMatch[1]);
    return `${prefix} ${nextStart}/${nextStart + 1}`;
  }
  const year = new Date().getFullYear();
  return `${prefix} ${year}/${year + 1}`;
}

export function hasFilledStudentOrgMembers(data: StudentOrgData): boolean {
  const isRealName = (n?: string | null) => {
    const clean = String(n || '').trim();
    return Boolean(clean) && !/^belum diisi$/i.test(clean);
  };
  if (data.executives.some((m) => isRealName(m.name))) return true;
  if (
    data.divisions.some(
      (d) => isRealName(d.coordinatorName) || d.members.some((m) => isRealName(m.name))
    )
  ) {
    return true;
  }
  return false;
}

function makePeriodSlugId(period: string): string {
  const slug = period
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return slug ? `period-${slug}` : `period-${Date.now()}`;
}

export function createStudentOrgArchiveEntry(current: StudentOrgData): StudentOrgPeriodArchive {
  const cleanPeriod = String(current.period || '').trim() || 'Masa Bakti Sebelumnya';
  return {
    id: makePeriodSlugId(cleanPeriod),
    period: cleanPeriod,
    archivedAt: new Date().toISOString(),
    title: current.title,
    subtitle: current.subtitle,
    description: current.description,
    logoUrl: current.logoUrl,
    advisors: structuredClone(current.advisors),
    executives: structuredClone(current.executives),
    divisions: structuredClone(current.divisions),
    rosterMembers: Array.isArray(current.rosterMembers)
      ? structuredClone(current.rosterMembers)
      : [],
    workPrograms: Array.isArray(current.workPrograms)
      ? structuredClone(current.workPrograms)
      : [],
    workProgramPdfUrl: current.workProgramPdfUrl || '',
    workProgramPdfName: current.workProgramPdfName || '',
  };
}

export function sortStudentOrgArchives(
  archives: StudentOrgPeriodArchive[]
): StudentOrgPeriodArchive[] {
  return [...archives].sort((a, b) => {
    const keyDiff = extractPeriodSortKey(b.period) - extractPeriodSortKey(a.period);
    if (keyDiff !== 0) return keyDiff;
    return String(b.archivedAt || '').localeCompare(String(a.archivedAt || ''));
  });
}

export function upsertStudentOrgArchive(
  archives: StudentOrgPeriodArchive[],
  entry: StudentOrgPeriodArchive
): StudentOrgPeriodArchive[] {
  const targetKey = entry.period.trim().toLowerCase();
  const next = archives.filter(
    (a) => a.period.trim().toLowerCase() !== targetKey && a.id !== entry.id
  );
  next.push(entry);
  return sortStudentOrgArchives(next);
}

export function startNewStudentOrgPeriod(
  current: StudentOrgData,
  newPeriodRaw: string,
  options?: { keepAdvisors?: boolean; keepDivisionTemplates?: boolean }
): StudentOrgData {
  const keepAdvisors = options?.keepAdvisors !== false;
  const keepDivisionTemplates = options?.keepDivisionTemplates !== false;
  const nextPeriod =
    normalizePeriodLabel(newPeriodRaw) || suggestNextPeriodLabel(current.period);

  const existingArchives = Array.isArray(current.archives) ? [...current.archives] : [];
  const archivedCurrent = createStudentOrgArchiveEntry(current);
  const nextArchives = upsertStudentOrgArchive(existingArchives, archivedCurrent).filter(
    (a) => a.period.trim().toLowerCase() !== nextPeriod.trim().toLowerCase()
  );

  return {
    ...current,
    period: nextPeriod,
    advisors: keepAdvisors ? structuredClone(current.advisors) : [],
    executives: current.executives.map((ex, idx) => ({
      id: `${current.orgType}-exec-${Date.now()}-${idx + 1}`,
      roleTitle: ex.roleTitle,
      name: '',
      className: '',
      photoUrl: '',
      tier: ex.tier,
    })),
    divisions: keepDivisionTemplates
      ? current.divisions.map((div, idx) => ({
          id: `${current.orgType}-div-${Date.now()}-${idx + 1}`,
          name: div.name,
          focus: div.focus,
          advisorName: keepAdvisors ? div.advisorName || '' : '',
          coordinatorName: '',
          coordinatorRole: div.coordinatorRole,
          coordinatorClass: '',
          coordinatorPhoto: '',
          members: [],
        }))
      : [],
    workProgramPdfUrl: '',
    workProgramPdfName: '',
    archives: nextArchives,
  };
}

export function activateArchivedStudentOrgPeriod(
  current: StudentOrgData,
  archiveId: string
): StudentOrgData {
  const existingArchives = Array.isArray(current.archives) ? [...current.archives] : [];
  const target = existingArchives.find((a) => a.id === archiveId);
  if (!target) return current;

  const archivedCurrent = createStudentOrgArchiveEntry(current);
  const nextArchives = upsertStudentOrgArchive(
    existingArchives.filter((a) => a.id !== archiveId),
    archivedCurrent
  ).filter((a) => a.period.trim().toLowerCase() !== target.period.trim().toLowerCase());

  return {
    orgType: current.orgType,
    title: target.title || current.title,
    subtitle: target.subtitle || current.subtitle,
    period: target.period,
    description: target.description ?? current.description,
    logoUrl: target.logoUrl || current.logoUrl,
    advisors: structuredClone(target.advisors),
    executives: structuredClone(target.executives),
    divisions: structuredClone(target.divisions),
    rosterMembers: Array.isArray(target.rosterMembers)
      ? structuredClone(target.rosterMembers)
      : [],
    workPrograms: Array.isArray(target.workPrograms)
      ? structuredClone(target.workPrograms)
      : [],
    workProgramPdfUrl: target.workProgramPdfUrl || '',
    workProgramPdfName: target.workProgramPdfName || '',
    archives: nextArchives,
  };
}

export function addHistoricalStudentOrgArchive(
  current: StudentOrgData,
  archivePeriodRaw: string,
  options?: { keepAdvisors?: boolean; keepDivisionTemplates?: boolean }
): { nextOrg: StudentOrgData; archiveId: string } {
  const keepAdvisors = options?.keepAdvisors !== false;
  const keepDivisionTemplates = options?.keepDivisionTemplates !== false;
  const periodLabel =
    normalizePeriodLabel(archivePeriodRaw) || suggestPreviousPeriodLabel(current.period);
  const archiveId = makePeriodSlugId(periodLabel);

  const newEntry: StudentOrgPeriodArchive = {
    id: archiveId,
    period: periodLabel,
    archivedAt: new Date().toISOString(),
    title: current.title,
    subtitle: current.subtitle,
    description: current.description,
    logoUrl: current.logoUrl,
    advisors: keepAdvisors ? structuredClone(current.advisors) : [],
    executives: current.executives.map((ex, idx) => ({
      id: `${current.orgType}-arch-exec-${Date.now()}-${idx + 1}`,
      roleTitle: ex.roleTitle,
      name: '',
      className: '',
      photoUrl: '',
      tier: ex.tier,
    })),
    divisions: keepDivisionTemplates
      ? current.divisions.map((div, idx) => ({
          id: `${current.orgType}-arch-div-${Date.now()}-${idx + 1}`,
          name: div.name,
          focus: div.focus,
          advisorName: keepAdvisors ? div.advisorName || '' : '',
          coordinatorName: '',
          coordinatorRole: div.coordinatorRole,
          coordinatorClass: '',
          coordinatorPhoto: '',
          members: [],
        }))
      : [],
    rosterMembers: [],
    workPrograms: [],
  };

  const existingArchives = Array.isArray(current.archives) ? [...current.archives] : [];
  const nextArchives = upsertStudentOrgArchive(existingArchives, newEntry).filter(
    (a) => a.period.trim().toLowerCase() !== current.period.trim().toLowerCase()
  );

  return {
    nextOrg: {
      ...current,
      archives: nextArchives,
    },
    archiveId,
  };
}

export function preserveStudentOrgArchivesOnSave(
  previous: StudentOrgData | null,
  incoming: StudentOrgData
): StudentOrgData {
  const incomingPeriodKey = String(incoming.period || '').trim().toLowerCase();
  let merged: StudentOrgPeriodArchive[] = [];

  if (previous && Array.isArray(previous.archives)) {
    for (const prevArch of previous.archives) {
      if (prevArch.period.trim().toLowerCase() === incomingPeriodKey) continue;
      merged = upsertStudentOrgArchive(merged, prevArch);
    }
  }

  if (Array.isArray(incoming.archives)) {
    for (const incArch of incoming.archives) {
      if (incArch.period.trim().toLowerCase() === incomingPeriodKey) continue;
      merged = upsertStudentOrgArchive(merged, incArch);
    }
  }

  if (previous) {
    const prevPeriodKey = String(previous.period || '').trim().toLowerCase();
    if (
      prevPeriodKey &&
      prevPeriodKey !== incomingPeriodKey &&
      hasFilledStudentOrgMembers(previous) &&
      !merged.some((a) => a.period.trim().toLowerCase() === prevPeriodKey)
    ) {
      merged = upsertStudentOrgArchive(merged, createStudentOrgArchiveEntry(previous));
    }
  }

  return {
    ...incoming,
    archives: merged,
  };
}

function sanitizeArchiveList(
  rawArchives: unknown,
  fallback: StudentOrgData
): StudentOrgPeriodArchive[] {
  if (!Array.isArray(rawArchives)) return [];
  let list: StudentOrgPeriodArchive[] = [];
  for (const raw of rawArchives) {
    if (!raw || typeof raw !== 'object') continue;
    const item = raw as Partial<StudentOrgPeriodArchive>;
    const period = typeof item.period === 'string' ? item.period.trim() : '';
    if (!period) continue;
    const entry: StudentOrgPeriodArchive = {
      id: typeof item.id === 'string' && item.id.trim() ? item.id.trim() : makePeriodSlugId(period),
      period,
      archivedAt:
        typeof item.archivedAt === 'string' && item.archivedAt.trim()
          ? item.archivedAt
          : new Date().toISOString(),
      title: typeof item.title === 'string' && item.title.trim() ? item.title : fallback.title,
      subtitle:
        typeof item.subtitle === 'string' && item.subtitle.trim()
          ? item.subtitle
          : fallback.subtitle,
      description:
        typeof item.description === 'string' ? item.description : fallback.description,
      logoUrl:
        typeof item.logoUrl === 'string' && item.logoUrl.trim() ? item.logoUrl : fallback.logoUrl,
      advisors: Array.isArray(item.advisors) ? item.advisors : [],
      executives: Array.isArray(item.executives) ? item.executives : [],
      divisions: Array.isArray(item.divisions) ? item.divisions : [],
      rosterMembers: Array.isArray(item.rosterMembers) ? item.rosterMembers : [],
      workPrograms: Array.isArray(item.workPrograms) ? item.workPrograms : [],
      workProgramPdfUrl:
        typeof item.workProgramPdfUrl === 'string' ? item.workProgramPdfUrl.trim() : '',
      workProgramPdfName:
        typeof item.workProgramPdfName === 'string' ? item.workProgramPdfName.trim() : '',
    };
    list = upsertStudentOrgArchive(list, entry);
  }
  return list;
}

export const DEFAULT_OSIS_STRUCTURE: StudentOrgData = {
  orgType: 'osis',
  title: 'Pengurus OSIS SMA Negeri 1 Gianyar',
  subtitle: 'Organisasi Siswa Intra Sekolah • Widya Wahana Bhakti',
  period: 'Masa Bakti 2025/2026',
  description:
    'OSIS SMA Negeri 1 Gianyar merupakan wadah resmi penggerak kegiatan kesiswaan, kepemimpinan, kreativitas, dan pengabdian peserta didik.',
  logoUrl: '/images/logo-dosman.webp?v=2',
  advisors: [
    {
      id: 'osis-adv-1',
      roleTitle: 'Penanggung Jawab (Kepala Sekolah)',
      name: 'I Wayan Sudra Astra, S.Pd., M.Pd',
      className: 'Kepala Sekolah',
      photoUrl: '',
    },
    {
      id: 'osis-adv-2',
      roleTitle: 'Pembina OSIS',
      name: 'Kadek Raka Asmara, S.Pd',
      className: 'Waka Kesiswaan',
      photoUrl: '',
    },
  ],
  executives: [
    {
      id: 'osis-ketua',
      roleTitle: 'Ketua Umum OSIS',
      name: 'Belum Diisi',
      className: 'Kelas XI',
      photoUrl: '',
      tier: 'ketua',
    },
    {
      id: 'osis-wakil-1',
      roleTitle: 'Wakil Ketua I',
      name: 'Belum Diisi',
      className: 'Kelas XI',
      photoUrl: '',
      tier: 'wakil',
    },
    {
      id: 'osis-wakil-2',
      roleTitle: 'Wakil Ketua II',
      name: 'Belum Diisi',
      className: 'Kelas X',
      photoUrl: '',
      tier: 'wakil',
    },
    {
      id: 'osis-sek-1',
      roleTitle: 'Sekretaris Umum',
      name: 'Belum Diisi',
      className: 'Kelas XI',
      photoUrl: '',
      tier: 'sekretaris_bendahara',
    },
    {
      id: 'osis-bend-1',
      roleTitle: 'Bendahara Umum',
      name: 'Belum Diisi',
      className: 'Kelas XI',
      photoUrl: '',
      tier: 'sekretaris_bendahara',
    },
  ],
  divisions: [
    {
      id: 'sekbid-1',
      name: 'Seksi Bidang 1',
      focus: 'Keimanan dan Ketaqwaan terhadap Tuhan YME',
      coordinatorName: 'Belum Diisi',
      coordinatorRole: 'Koordinator Sekbid 1',
      coordinatorClass: '',
      coordinatorPhoto: '',
      members: [],
    },
    {
      id: 'sekbid-2',
      name: 'Seksi Bidang 2',
      focus: 'Budi Pekerti Luhur & Akhlak Mulia',
      coordinatorName: 'Belum Diisi',
      coordinatorRole: 'Koordinator Sekbid 2',
      coordinatorClass: '',
      coordinatorPhoto: '',
      members: [],
    },
    {
      id: 'sekbid-3',
      name: 'Seksi Bidang 3',
      focus: 'Kepribadian Unggul, Wawasan Kebangsaan & Bela Negara',
      coordinatorName: 'Belum Diisi',
      coordinatorRole: 'Koordinator Sekbid 3',
      coordinatorClass: '',
      coordinatorPhoto: '',
      members: [],
    },
    {
      id: 'sekbid-4',
      name: 'Seksi Bidang 4',
      focus: 'Prestasi Akademik, Seni & Olahraga',
      coordinatorName: 'Belum Diisi',
      coordinatorRole: 'Koordinator Sekbid 4',
      coordinatorClass: '',
      coordinatorPhoto: '',
      members: [],
    },
  ],
};

export const DEFAULT_MPK_STRUCTURE: StudentOrgData = {
  orgType: 'mpk',
  title: 'Pengurus MPK SMA Negeri 1 Gianyar',
  subtitle: 'Majelis Perwakilan Kelas • Widya Wahana Bhakti',
  period: 'Masa Bakti 2025/2026',
  description:
    'MPK SMA Negeri 1 Gianyar bertugas menampung aspirasi peserta didik, menyusun garis besar program kerja, serta mengawasi dan mengevaluasi kinerja OSIS.',
  logoUrl: '/images/logo-dosman.webp?v=2',
  advisors: [
    {
      id: 'mpk-adv-1',
      roleTitle: 'Penanggung Jawab (Kepala Sekolah)',
      name: 'I Wayan Sudra Astra, S.Pd., M.Pd',
      className: 'Kepala Sekolah',
      photoUrl: '',
    },
    {
      id: 'mpk-adv-2',
      roleTitle: 'Pembina MPK',
      name: 'Kadek Raka Asmara, S.Pd',
      className: 'Waka Kesiswaan',
      photoUrl: '',
    },
  ],
  executives: [
    {
      id: 'mpk-ketua',
      roleTitle: 'Ketua Umum MPK',
      name: 'Belum Diisi',
      className: 'Kelas XI',
      photoUrl: '',
      tier: 'ketua',
    },
    {
      id: 'mpk-wakil',
      roleTitle: 'Wakil Ketua MPK',
      name: 'Belum Diisi',
      className: 'Kelas XI',
      photoUrl: '',
      tier: 'wakil',
    },
    {
      id: 'mpk-sek',
      roleTitle: 'Sekretaris MPK',
      name: 'Belum Diisi',
      className: 'Kelas XI',
      photoUrl: '',
      tier: 'sekretaris_bendahara',
    },
    {
      id: 'mpk-bend',
      roleTitle: 'Bendahara MPK',
      name: 'Belum Diisi',
      className: 'Kelas XI',
      photoUrl: '',
      tier: 'sekretaris_bendahara',
    },
  ],
  divisions: [
    {
      id: 'komisi-a',
      name: 'Komisi A',
      focus: 'Aspirasi & Komunikasi Peserta Didik',
      coordinatorName: 'Belum Diisi',
      coordinatorRole: 'Ketua Komisi A',
      coordinatorClass: '',
      coordinatorPhoto: '',
      members: [],
    },
    {
      id: 'komisi-b',
      name: 'Komisi B',
      focus: 'Pengawasan & Evaluasi Program Kerja OSIS',
      coordinatorName: 'Belum Diisi',
      coordinatorRole: 'Ketua Komisi B',
      coordinatorClass: '',
      coordinatorPhoto: '',
      members: [],
    },
    {
      id: 'komisi-c',
      name: 'Komisi C',
      focus: 'Tata Tertib, AD/ART & Kaderisasi',
      coordinatorName: 'Belum Diisi',
      coordinatorRole: 'Ketua Komisi C',
      coordinatorClass: '',
      coordinatorPhoto: '',
      members: [],
    },
  ],
};

const DEGREE_ONLY_REGEX =
  /^((s|m|d|b|ph)\s*\.?\s*[a-z]{1,5}(\s*\.?\s*[a-z]{1,4})?\.?|a\s*\.?\s*md\.?|gr\.?|dr\.?|drs\.?|dra\.?|ir\.?|prof\.?|s\s*\.?\s*pd\s*\.?\s*[a-z]?\.?|m\s*\.?\s*pd\.?|m\s*\.?\s*m\.?|m\s*\.?\s*si\.?|s\s*\.?\s*si\.?|s\s*\.?\s*kom\.?|m\s*\.?\s*kom\.?|s\s*\.?\s*ag\.?|s\s*\.?\s*e\.?|s\s*\.?\s*h\.?|s\s*\.?\s*s\.?|s\s*\.?\s*sn\.?|s\s*\.?\s*or\.?|s\s*\.?\s*sos\.?|s\s*\.?\s*psi\.?|s\s*\.?\s*t\.?|s\s*\.?\s*ak\.?|m\s*\.?\s*hum\.?)$/i;

export function isAcademicDegreeOnly(segment: string): boolean {
  const clean = String(segment || '').trim();
  if (!clean) return false;
  // Cek per sub-bagian jika ada beberapa gelar dipisah spasi (mis. "S.Pd. Gr.")
  const parts = clean.split(/\s+/).filter(Boolean);
  return parts.length > 0 && parts.every((p) => DEGREE_ONLY_REGEX.test(p));
}

export function splitPembinaNames(raw: string): string[] {
  const rawParts = String(raw || '')
    .split(/[,;\n]+/)
    .map((s) => s.trim())
    .filter((s) => s && s !== '-' && s !== '—');

  const merged: string[] = [];
  for (const part of rawParts) {
    if (isAcademicDegreeOnly(part) && merged.length > 0) {
      merged[merged.length - 1] = `${merged[merged.length - 1]}, ${part}`;
    } else if (!isAcademicDegreeOnly(part)) {
      merged.push(part);
    }
  }
  return merged;
}

function sanitizeExtraAdvisors(advisors: StudentOrgMember[]): StudentOrgMember[] {
  const cleaned: StudentOrgMember[] = [];
  for (const adv of advisors) {
    const nm = String(adv.name || '').trim();
    if (!nm || nm === '-' || nm === '—') continue;
    if (isAcademicDegreeOnly(nm)) {
      if (cleaned.length > 0) {
        cleaned[cleaned.length - 1] = {
          ...cleaned[cleaned.length - 1],
          name: `${cleaned[cleaned.length - 1].name}, ${nm}`,
        };
      }
      continue;
    }
    cleaned.push(adv);
  }
  return cleaned.map((adv, idx) => ({
    ...adv,
    roleTitle: /^Pembina\s+\d+$/i.test(adv.roleTitle.trim())
      ? cleaned.length > 1
        ? `Pembina ${idx + 1}`
        : 'Pembina'
      : adv.roleTitle,
  }));
}

export function buildDefaultExtraOrg(extra: {
  id: number;
  name: string;
  description: string;
  pembinaNames: string;
  ketuaName: string;
  logoUrl: string;
}): StudentOrgData {
  const pembinaList = splitPembinaNames(extra.pembinaNames);

  const advisors: StudentOrgMember[] = pembinaList.map((name, idx) => ({
    id: `ekstra-${extra.id}-adv-${idx + 1}`,
    roleTitle: pembinaList.length > 1 ? `Pembina ${idx + 1}` : 'Pembina',
    name,
    className: `Pembina ${extra.name}`,
    photoUrl: '',
  }));

  const executives: StudentOrgMember[] = [
    {
      id: `ekstra-${extra.id}-ketua`,
      roleTitle: `Ketua ${extra.name}`,
      name: extra.ketuaName || 'Belum Diisi',
      className: '',
      photoUrl: '',
      tier: 'ketua',
    },
    {
      id: `ekstra-${extra.id}-wakil`,
      roleTitle: 'Wakil Ketua',
      name: 'Belum Diisi',
      className: '',
      photoUrl: '',
      tier: 'wakil',
    },
    {
      id: `ekstra-${extra.id}-sek`,
      roleTitle: 'Sekretaris',
      name: 'Belum Diisi',
      className: '',
      photoUrl: '',
      tier: 'sekretaris_bendahara',
    },
    {
      id: `ekstra-${extra.id}-bend`,
      roleTitle: 'Bendahara',
      name: 'Belum Diisi',
      className: '',
      photoUrl: '',
      tier: 'sekretaris_bendahara',
    },
  ];

  return {
    orgType: 'ekstra',
    title: `Pengurus Ekstrakurikuler ${extra.name}`,
    subtitle: 'SMA Negeri 1 Gianyar • Widya Wahana Bhakti',
    period: 'Masa Bakti 2025/2026',
    description:
      extra.description ||
      `Struktur kepengurusan dan pembina ekstrakurikuler ${extra.name} SMA Negeri 1 Gianyar.`,
    logoUrl: extra.logoUrl || '/images/logo-dosman.webp?v=2',
    advisors,
    executives,
    divisions: [],
  };
}

export function parseExtraOrg(extra: {
  id: number;
  name: string;
  description: string;
  pembinaNames: string;
  ketuaName: string;
  logoUrl: string;
  structureJson?: string;
}): StudentOrgData {
  const fallback = buildDefaultExtraOrg(extra);
  if (!extra.structureJson || !extra.structureJson.trim()) return fallback;
  try {
    const parsed = JSON.parse(extra.structureJson) as Partial<StudentOrgData>;
    return {
      orgType: 'ekstra',
      title: typeof parsed.title === 'string' && parsed.title.trim() ? parsed.title : fallback.title,
      subtitle:
        typeof parsed.subtitle === 'string' && parsed.subtitle.trim()
          ? parsed.subtitle
          : fallback.subtitle,
      period:
        typeof parsed.period === 'string' && parsed.period.trim() ? parsed.period : fallback.period,
      description:
        typeof parsed.description === 'string' ? parsed.description : fallback.description,
      logoUrl:
        typeof parsed.logoUrl === 'string' && parsed.logoUrl.trim()
          ? parsed.logoUrl
          : fallback.logoUrl,
      advisors:
        Array.isArray(parsed.advisors) && parsed.advisors.length > 0
          ? sanitizeExtraAdvisors(parsed.advisors)
          : fallback.advisors,
      executives: Array.isArray(parsed.executives) ? parsed.executives : fallback.executives,
      divisions: Array.isArray(parsed.divisions) ? parsed.divisions : fallback.divisions,
      rosterMembers: Array.isArray(parsed.rosterMembers) ? parsed.rosterMembers : [],
      workPrograms: Array.isArray(parsed.workPrograms) ? parsed.workPrograms : [],
      workProgramPdfUrl:
        typeof parsed.workProgramPdfUrl === 'string' ? parsed.workProgramPdfUrl.trim() : '',
      workProgramPdfName:
        typeof parsed.workProgramPdfName === 'string' ? parsed.workProgramPdfName.trim() : '',
      archives: sanitizeArchiveList(parsed.archives, fallback),
    };
  } catch {
    return fallback;
  }
}

export function parseStudentOrg(
  rawJson: string | undefined,
  orgType: StudentOrgType
): StudentOrgData {
  const fallback = orgType === 'mpk' ? DEFAULT_MPK_STRUCTURE : DEFAULT_OSIS_STRUCTURE;
  if (!rawJson || !rawJson.trim()) return fallback;

  try {
    const parsed = JSON.parse(rawJson) as Partial<StudentOrgData>;
    return {
      orgType,
      title: typeof parsed.title === 'string' && parsed.title.trim() ? parsed.title : fallback.title,
      subtitle:
        typeof parsed.subtitle === 'string' && parsed.subtitle.trim()
          ? parsed.subtitle
          : fallback.subtitle,
      period: typeof parsed.period === 'string' && parsed.period.trim() ? parsed.period : fallback.period,
      description:
        typeof parsed.description === 'string' ? parsed.description : fallback.description,
      logoUrl: typeof parsed.logoUrl === 'string' ? parsed.logoUrl : fallback.logoUrl,
      advisors: Array.isArray(parsed.advisors) ? parsed.advisors : fallback.advisors,
      executives: Array.isArray(parsed.executives) ? parsed.executives : fallback.executives,
      divisions: Array.isArray(parsed.divisions) ? parsed.divisions : fallback.divisions,
      rosterMembers: Array.isArray(parsed.rosterMembers) ? parsed.rosterMembers : [],
      workPrograms: Array.isArray(parsed.workPrograms) ? parsed.workPrograms : [],
      workProgramPdfUrl:
        typeof parsed.workProgramPdfUrl === 'string' ? parsed.workProgramPdfUrl.trim() : '',
      workProgramPdfName:
        typeof parsed.workProgramPdfName === 'string' ? parsed.workProgramPdfName.trim() : '',
      archives: sanitizeArchiveList(parsed.archives, fallback),
    };
  } catch {
    return fallback;
  }
}
