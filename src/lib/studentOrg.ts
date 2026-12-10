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

export function buildDefaultExtraOrg(extra: {
  id: number;
  name: string;
  description: string;
  pembinaNames: string;
  ketuaName: string;
  logoUrl: string;
}): StudentOrgData {
  const pembinaList = extra.pembinaNames
    .split(/[,;]+/)
    .map((s) => s.trim())
    .filter((s) => s && s !== '-' && s !== '—');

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
      advisors: Array.isArray(parsed.advisors) && parsed.advisors.length > 0 ? parsed.advisors : fallback.advisors,
      executives: Array.isArray(parsed.executives) ? parsed.executives : fallback.executives,
      divisions: Array.isArray(parsed.divisions) ? parsed.divisions : fallback.divisions,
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
    };
  } catch {
    return fallback;
  }
}
