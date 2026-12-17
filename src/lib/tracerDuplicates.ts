export interface DuplicateCandidateLike {
  id?: number;
  fullName: string;
  graduationYear: number;
  phone?: string | null;
  email?: string | null;
  nisn?: string | null;
  status?: string | null;
}

export interface DuplicateMatchResult {
  kind: 'none' | 'hard' | 'soft';
  field?: 'phone' | 'nisn' | 'email' | 'name_year' | 'name_similar';
  reason?: string;
  similarity?: number;
  matched?: {
    id: number;
    fullName: string;
    graduationYear: number;
  };
}

export interface DuplicateWarningInfo {
  severity: 'high' | 'medium';
  matchedIds: number[];
  reasons: string[];
}

const HONORIFIC_OR_DEGREE_TOKENS = new Set([
  'dr',
  'drg',
  'prof',
  'ir',
  'drs',
  'dra',
  'h',
  'hj',
  'ns',
  'apt',
  'gr',
  'spd',
  'skom',
  'st',
  'se',
  'sh',
  'sked',
  'ssi',
  'ssos',
  'spsi',
  'sak',
  'sfarm',
  'sgz',
  'skep',
  'sp',
  'spt',
  'spi',
  'sip',
  'shum',
  'ssn',
  'sor',
  'sstat',
  'skm',
  'str',
  'sab',
  'sap',
  'mpd',
  'mkom',
  'mt',
  'msi',
  'msc',
  'mm',
  'mh',
  'mkes',
  'meng',
  'mba',
  'phd',
  'amd',
  'bsc',
  'ba',
  'spa',
  'sppd',
  'spog',
  'spb',
]);

/**
 * Menstandarkan nomor WhatsApp menjadi format digit konsisten (`628...`)
 * sehingga `0812-345`, `+62 812 345`, dan `62812345` terbaca identik.
 */
export function canonicalizePhoneId(raw?: string | null): string {
  const digits = String(raw || '').replace(/\D/g, '');
  if (digits.length < 8) return '';
  if (digits.startsWith('0')) return `62${digits.slice(1)}`;
  if (digits.startsWith('8')) return `62${digits}`;
  return digits;
}

export function canonicalizeEmail(raw?: string | null): string {
  const trimmed = String(raw || '').trim().toLowerCase();
  if (!trimmed || !trimmed.includes('@')) return '';
  return trimmed;
}

export function canonicalizeNisn(raw?: string | null): string {
  const digits = String(raw || '').replace(/\D/g, '');
  return digits.length >= 6 ? digits : '';
}

/**
 * Membersihkan nama lengkap dari tanda baca, huruf kapital, spasi ganda,
 * serta gelar akademik/profesi umum agar deteksi nama duplikat akurat.
 */
export function canonicalizeName(raw?: string | null): string {
  const normalized = String(raw || '')
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '');

  // Pisahkan token berdasarkan spasi / koma / titik koma, hapus titik internal gelar (S.Pd -> spd)
  const rawTokens = normalized
    .replace(/[,;/|]+/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  const cleanedTokens: string[] = [];
  for (let i = 0; i < rawTokens.length; i++) {
    const compact = rawTokens[i].replace(/[^a-z0-9]/g, '');
    if (!compact) continue;
    // Buang token gelar jika di awal/akhir atau memiliki tanda titik singkatan gelar
    const hadDot = rawTokens[i].includes('.');
    const isEdge = i === 0 || i >= rawTokens.length - 3;
    if (HONORIFIC_OR_DEGREE_TOKENS.has(compact) && (hadDot || isEdge)) {
      continue;
    }
    const words = rawTokens[i]
      .replace(/[^a-z0-9]+/g, ' ')
      .trim()
      .split(/\s+/)
      .filter(Boolean);
    cleanedTokens.push(...words);
  }

  return cleanedTokens.join(' ').trim();
}

function levenshteinDistance(a: string, b: string): number {
  if (a === b) return 0;
  if (!a.length) return b.length;
  if (!b.length) return a.length;

  const prev = new Array<number>(b.length + 1);
  const curr = new Array<number>(b.length + 1);
  for (let j = 0; j <= b.length; j++) prev[j] = j;

  for (let i = 1; i <= a.length; i++) {
    curr[0] = i;
    const ca = a.charCodeAt(i - 1);
    for (let j = 1; j <= b.length; j++) {
      const cost = ca === b.charCodeAt(j - 1) ? 0 : 1;
      curr[j] = Math.min(curr[j - 1] + 1, prev[j] + 1, prev[j - 1] + cost);
    }
    for (let j = 0; j <= b.length; j++) prev[j] = curr[j];
  }

  return prev[b.length];
}

export function computeNameSimilarity(nameA: string, nameB: string): number {
  const a = canonicalizeName(nameA);
  const b = canonicalizeName(nameB);
  if (!a || !b) return 0;
  if (a === b) return 1;
  const maxLen = Math.max(a.length, b.length);
  if (maxLen === 0) return 0;
  const dist = levenshteinDistance(a, b);
  return 1 - dist / maxLen;
}

export function findDuplicateMatch(
  candidate: DuplicateCandidateLike,
  existingRows: DuplicateCandidateLike[],
  options?: { excludeId?: number }
): DuplicateMatchResult {
  const candPhone = canonicalizePhoneId(candidate.phone);
  const candNisn = canonicalizeNisn(candidate.nisn);
  const candEmail = canonicalizeEmail(candidate.email);
  const candName = canonicalizeName(candidate.fullName);

  const activeRows = existingRows.filter(
    (row) => row.status !== 'rejected' && (options?.excludeId === undefined || row.id !== options.excludeId)
  );

  // Lapis 1 (Hard block): cocok persis pada kunci identitas pribadi (WA / NISN / Email)
  for (const row of activeRows) {
    const matched = {
      id: row.id ?? 0,
      fullName: row.fullName,
      graduationYear: row.graduationYear,
    };

    if (candPhone && canonicalizePhoneId(row.phone) === candPhone) {
      return {
        kind: 'hard',
        field: 'phone',
        reason: 'Nomor WhatsApp sudah terdaftar pada data alumni sebelumnya.',
        matched,
      };
    }
    if (candNisn && canonicalizeNisn(row.nisn) === candNisn) {
      return {
        kind: 'hard',
        field: 'nisn',
        reason: 'NISN sudah terdaftar pada data alumni sebelumnya.',
        matched,
      };
    }
    if (candEmail && canonicalizeEmail(row.email) === candEmail) {
      return {
        kind: 'hard',
        field: 'email',
        reason: 'Alamat email sudah terdaftar pada data alumni sebelumnya.',
        matched,
      };
    }
  }

  // Lapis 2 (Soft warning): nama sama persis atau mirip pada tahun lulus yang sama (namun kontak berbeda)
  // Tetap diizinkan masuk sebagai 'pending' agar tidak menolak 2 orang berbeda dengan nama sama,
  // dan dilewati oleh Cron Auto-Verify agar dicek & diverifikasi manual oleh Admin.
  if (candName) {
    for (const row of activeRows) {
      if (row.graduationYear === candidate.graduationYear && canonicalizeName(row.fullName) === candName) {
        return {
          kind: 'soft',
          field: 'name_year',
          similarity: 1,
          reason: `Nama sama persis dengan ${row.fullName} (Lulusan ${row.graduationYear}), namun kontak berbeda — perlu cek manual Admin.`,
          matched: {
            id: row.id ?? 0,
            fullName: row.fullName,
            graduationYear: row.graduationYear,
          },
        };
      }
    }
  }

  if (candName.length >= 5) {
    let bestRow: DuplicateCandidateLike | null = null;
    let bestSim = 0;

    for (const row of activeRows) {
      if (row.graduationYear !== candidate.graduationYear) continue;
      const rowName = canonicalizeName(row.fullName);
      if (rowName.length < 5) continue;
      const sim = computeNameSimilarity(candName, rowName);
      if (sim >= 0.85 && sim > bestSim) {
        bestSim = sim;
        bestRow = row;
      }
    }

    if (bestRow) {
      return {
        kind: 'soft',
        field: 'name_similar',
        similarity: bestSim,
        reason: `Nama mirip ${Math.round(bestSim * 100)}% dengan ${bestRow.fullName} (Lulusan ${bestRow.graduationYear}) — perlu cek manual Admin.`,
        matched: {
          id: bestRow.id ?? 0,
          fullName: bestRow.fullName,
          graduationYear: bestRow.graduationYear,
        },
      };
    }
  }

  return { kind: 'none' };
}

/**
 * Mendeteksi kelompok data berpotensi ganda di antara data aktif (status !== 'rejected')
 * untuk ditandai di Panel Admin dan dilewati oleh Auto-Verify.
 */
export function detectDuplicateGroups<T extends DuplicateCandidateLike & { id: number }>(
  rows: T[]
): Map<number, DuplicateWarningInfo> {
  const active = rows.filter((r) => r.status !== 'rejected');
  const map = new Map<number, DuplicateWarningInfo>();

  const addWarning = (
    id: number,
    otherId: number,
    severity: 'high' | 'medium',
    reason: string
  ) => {
    const prev = map.get(id);
    if (!prev) {
      map.set(id, { severity, matchedIds: [otherId], reasons: [reason] });
      return;
    }
    if (severity === 'high') prev.severity = 'high';
    if (!prev.matchedIds.includes(otherId)) prev.matchedIds.push(otherId);
    if (!prev.reasons.includes(reason)) prev.reasons.push(reason);
  };

  const prepped = active.map((row) => ({
    row,
    phone: canonicalizePhoneId(row.phone),
    email: canonicalizeEmail(row.email),
    nisn: canonicalizeNisn(row.nisn),
    name: canonicalizeName(row.fullName),
  }));

  for (let i = 0; i < prepped.length; i++) {
    const a = prepped[i];
    for (let j = i + 1; j < prepped.length; j++) {
      const b = prepped[j];

      const exactReasons: string[] = [];
      if (a.phone && b.phone && a.phone === b.phone) exactReasons.push('No. WA sama');
      if (a.nisn && b.nisn && a.nisn === b.nisn) exactReasons.push('NISN sama');
      if (a.email && b.email && a.email === b.email) exactReasons.push('Email sama');
      if (
        a.name &&
        b.name &&
        a.row.graduationYear === b.row.graduationYear &&
        a.name === b.name
      ) {
        exactReasons.push(`Nama & tahun lulus (${a.row.graduationYear}) sama`);
      }

      if (exactReasons.length > 0) {
        const label = exactReasons.join(' + ');
        addWarning(a.row.id, b.row.id, 'high', label);
        addWarning(b.row.id, a.row.id, 'high', label);
        continue;
      }

      if (
        a.row.graduationYear === b.row.graduationYear &&
        a.name.length >= 5 &&
        b.name.length >= 5
      ) {
        const sim = computeNameSimilarity(a.name, b.name);
        if (sim >= 0.85) {
          const pct = Math.round(sim * 100);
          const msg = `Nama mirip (${pct}%) pada Lulusan ${a.row.graduationYear}`;
          addWarning(a.row.id, b.row.id, 'medium', msg);
          addWarning(b.row.id, a.row.id, 'medium', msg);
        }
      }
    }
  }

  return map;
}
