/**
 * DUK — Daftar Urut Kepangkatan.
 *
 * Aturan urutan yang dipakai di seluruh Web DOSMAN (halaman publik & panel admin):
 *
 *   1. Kategori      : Guru lebih dulu, lalu Pegawai.
 *   2. Jabatan       : struktural lebih dulu (Kepala Sekolah → Wakil Kepala Sekolah →
 *                      Kepala Urusan/TU → Kepala Lab/Perpustakaan → Guru/Pembina → Staf).
 *   3. Pangkat       : golongan ruang lebih tinggi tampil lebih dulu (IV/e → I/a).
 *   4. TMT           : TMT lebih awal tampil lebih dulu.
 *   5. Usia          : tahun lahir NIP lebih tua tampil lebih dulu.
 *   6. Urutan manual : `sortOrder` sebagai cadangan bila semua kriteria di atas seri.
 *   7. Nama          : abjad A → Z sebagai penentu terakhir.
 *
 * Semua data bersumber dari SIMAK (`users.rank_grade`, `users.tmt_date`,
 * `users.position`, `users.employment_status`) lalu disimpan di `StaffProfile`.
 */

export type StaffCategory = 'guru' | 'pegawai';

// ---------------------------------------------------------------------------
// Pangkat / Golongan Ruang
// ---------------------------------------------------------------------------

/** Urutan resmi golongan PNS: I/a (1) sampai IV/e (17). */
export const RANK_GRADE_LABELS: ReadonlyArray<{ order: number; label: string; roman: string }> = [
  { order: 1, label: 'I/a', roman: 'I/a' },
  { order: 2, label: 'I/b', roman: 'I/b' },
  { order: 3, label: 'I/c', roman: 'I/c' },
  { order: 4, label: 'I/d', roman: 'I/d' },
  { order: 5, label: 'II/a', roman: 'II/a' },
  { order: 6, label: 'II/b', roman: 'II/b' },
  { order: 7, label: 'II/c', roman: 'II/c' },
  { order: 8, label: 'II/d', roman: 'II/d' },
  { order: 9, label: 'III/a', roman: 'III/a' },
  { order: 10, label: 'III/b', roman: 'III/b' },
  { order: 11, label: 'III/c', roman: 'III/c' },
  { order: 12, label: 'III/d', roman: 'III/d' },
  { order: 13, label: 'IV/a', roman: 'IV/a' },
  { order: 14, label: 'IV/b', roman: 'IV/b' },
  { order: 15, label: 'IV/c', roman: 'IV/c' },
  { order: 16, label: 'IV/d', roman: 'IV/d' },
  { order: 17, label: 'IV/e', roman: 'IV/e' },
];

export const UNKNOWN_RANK_GRADE_ORDER = 0;

/**
 * Peta nama pangkat → angka golongan.
 * Dipakai saat input hanya berisi nama pangkat tanpa angka golongan.
 */
const RANK_NAME_TO_ORDER: Readonly<Record<string, number>> = {
  'juru muda': 1, // I/a
  'juru muda tkt i': 2, // I/b
  'juru': 3, // I/c
  'juru tkt i': 4, // I/d
  'pengatur muda': 5, // II/a
  'pengatur muda tkt i': 6, // II/b
  'pengatur': 7, // II/c
  'pengatur tkt i': 8, // II/d
  'penata muda': 9, // III/a
  'penata muda tkt i': 10, // III/b
  penata: 11, // III/c
  'penata tkt i': 12, // III/d
  'pembina': 13, // IV/a
  'pembina tkt i': 14, // IV/b
  'pembina utama muda': 15, // IV/c
  'pembina utama madya': 16, // IV/d
  'pembina utama': 17, // IV/e
};

const ROMAN_VALUES: Readonly<Record<string, number>> = { i: 1, ii: 2, iii: 3, iv: 4 };

function normalizeText(value: string): string {
  return value
    .toLowerCase()
    .replace(/[._/\\-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/**
 * Mengubah teks pangkat/golongan bebas menjadi angka urutan 1..17.
 * Mendukung bentuk: "IV/a", "IV a", "4a", "Golongan IV/a",
 * "Pembina (IV/a)", "Pembina Tk. I", "Penata Muda / III-a", dan sejenisnya.
 *
 * @returns angka 1..17, atau 0 bila tidak dapat dikenali.
 */
export function parseRankGradeOrder(raw?: string | null): number {
  const text = String(raw || '').trim();
  if (!text) return UNKNOWN_RANK_GRADE_ORDER;

  const normalized = normalizeText(text);

  // 1) Pola angka golongan: "iv a" / "4a" / "3 b" / "golongan 4/a"
  const numericMatch = normalized.match(/\b(iv|iii|ii|i|[1-4])\s*([a-e])\b/);
  if (numericMatch) {
    const romanPart = numericMatch[1];
    const letter = numericMatch[2];
    const roman = ROMAN_VALUES[romanPart] ?? (/^[1-4]$/.test(romanPart) ? Number(romanPart) : 0);
    if (roman >= 1 && roman <= 4) {
      const letterIndex = letter.charCodeAt(0) - 96; // a=1 .. e=5
      if (letterIndex >= 1 && letterIndex <= 4) {
        return (roman - 1) * 4 + letterIndex;
      }
    }
  }

  // 2) Nama pangkat tanpa angka, mis. "Pembina", "Penata Muda Tk. I"
  //    "Tk." / "Tk" diseragamkan menjadi "Tkt" agar cocok dengan peta nama pangkat.
  const nameOnly = normalized
    .replace(/\btk\b/g, 'tkt')
    .replace(/\b(golongan|gol|ruang|pangkat|tingkat)\b/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  // Cek dari frasa terpanjang agar "Pembina Utama Muda" tidak tertangkap "Pembina"
  const candidates = Object.keys(RANK_NAME_TO_ORDER)
    .filter((key) => key !== 'pembina')
    .sort((a, b) => b.length - a.length);

  for (const key of candidates) {
    if (nameOnly === key) return RANK_NAME_TO_ORDER[key];
  }
  for (const key of candidates) {
    if (nameOnly.startsWith(key)) return RANK_NAME_TO_ORDER[key];
  }
  if (nameOnly.includes('pembina utama')) return 17;
  if (nameOnly.includes('pembina')) return 13;

  return UNKNOWN_RANK_GRADE_ORDER;
}

/** Label tampilan golongan, mis. "IV/a". Mengembalikan string kosong bila tidak dikenali. */
export function formatRankGrade(raw?: string | null): string {
  const order = parseRankGradeOrder(raw);
  if (order === UNKNOWN_RANK_GRADE_ORDER) return String(raw || '').trim();
  return RANK_GRADE_LABELS[order - 1]?.label || '';
}

// ---------------------------------------------------------------------------
// Jabatan struktural
// ---------------------------------------------------------------------------

/**
 * Prioritas jabatan struktural. Angka kecil tampil lebih dulu.
 * Ubah di sini bila struktur organisasi sekolah berubah.
 */
export const POSITION_ORDER: Readonly<Record<string, number>> = {
  'kepala sekolah': 1,
  'analis sdm aparatur': 2,
  'analis sdm': 2,
  'analisis sdm': 2,
  'wakil kepala sekolah': 3,
  'wakil kepala': 3,
  wakasek: 3,
  'waka kurikulum': 3,
  'waka kesiswaan': 3,
  'waka humas': 3,
  'waka sarpras': 3,
  'waka bidang': 3,
  'kepala tata usaha': 4,
  'kepala urusan': 4,
  'ka tu': 4,
  kasubag: 4,
  'koordinator bk': 5,
  'kepala laboratorium': 5,
  'kepala perpustakaan': 5,
  'kepala bengkel': 5,
  'kepala program keahlian': 5,
  guru: 6,
  pembina: 6,
  'guru bimbingan konseling': 6,
  'tenaga administrasi': 7,
  'staf tata usaha': 7,
  'tenaga kependidikan': 7,
  pustakawan: 7,
  laboran: 7,
  satpam: 8,
  'tenaga kebersihan': 8,
};

/** Jabatan yang tidak dikenali tampil setelah jabatan yang dikenali. */
export const UNKNOWN_POSITION_ORDER = 999;

function matchPositionOrder(normalized: string): number | null {
  if (!normalized) return null;

  if (POSITION_ORDER[normalized] !== undefined) return POSITION_ORDER[normalized];

  // Cocokkan dari frasa terpanjang agar "wakil kepala sekolah" menang atas "kepala sekolah"
  const keys = Object.keys(POSITION_ORDER).sort((a, b) => b.length - a.length);
  for (const key of keys) {
    if (normalized.includes(key)) return POSITION_ORDER[key];
  }
  return null;
}

/**
 * Mengubah teks jabatan bebas menjadi prioritas struktural.
 * Contoh: "Wakil Kepala Sekolah Bidang Kurikulum" → 2.
 *
 * @returns angka prioritas (1..7), atau 999 bila tanpa jabatan struktural.
 */
export function parsePositionOrder(
  rawPosition?: string | null,
  category?: StaffCategory
): number {
  const normalized = normalizeText(String(rawPosition || ''));
  const matched = matchPositionOrder(normalized);
  if (matched !== null) return matched;

  // Tanpa jabatan eksplisit: guru & pegawai diberi prioritas berdasarkan kategori
  if (category === 'guru') return POSITION_ORDER.guru;
  if (category === 'pegawai') return POSITION_ORDER['tenaga administrasi'];
  return UNKNOWN_POSITION_ORDER;
}

/**
 * Menentukan nilai `positionOrder` final untuk disimpan/ditampilkan.
 *
 * Urutan keputusan:
 *  1. Jabatan dikenali → pakai prioritas jabatan tersebut.
 *  2. Jabatan ada tapi tidak dikenali (mis. "Wali Kelas XI IPA 1", "Koordinator
 *     Literasi") → pakai nilai tersimpan bila wajar, jika tidak pakai prioritas
 *     kategori agar tidak terlempar ke belakang seluruh guru/pegawai.
 *  3. Jabatan kosong → prioritas kategori.
 */
export function resolvePositionOrderValue(
  rawPosition: string | null | undefined,
  storedOrder: number | null | undefined,
  category: StaffCategory
): number {
  const categoryOrder =
    category === 'guru'
      ? POSITION_ORDER.guru
      : POSITION_ORDER['tenaga administrasi'];

  const normalized = normalizeText(String(rawPosition || ''));
  if (!normalized) return categoryOrder;

  const matched = matchPositionOrder(normalized);
  if (matched !== null) return matched;

  // Jabatan ada tapi bukan jabatan struktural yang dikenali
  if (
    typeof storedOrder === 'number' &&
    Number.isFinite(storedOrder) &&
    storedOrder > 0 &&
    storedOrder < UNKNOWN_POSITION_ORDER
  ) {
    return storedOrder;
  }

  return categoryOrder;
}

// ---------------------------------------------------------------------------
// TMT (Terhitung Mulai Tanggal)
// ---------------------------------------------------------------------------

/**
 * Mengubah nilai TMT (ISO string / Date / "YYYY-MM-DD") menjadi Date.
 * Mengembalikan null bila kosong atau tidak valid.
 */
export function parseTmtDate(value?: unknown): Date | null {
  if (value === null || value === undefined || value === '') return null;
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value;

  const text = String(value).trim();
  if (!text) return null;

  // Format Indonesia "DD-MM-YYYY" / "DD/MM/YYYY"
  const dmy = text.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  if (dmy) {
    const [, d, m, y] = dmy;
    const parsed = new Date(Number(y), Number(m) - 1, Number(d));
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }

  const parsed = new Date(text);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

// ---------------------------------------------------------------------------
// Komparator DUK
// ---------------------------------------------------------------------------

export interface DukSortable {
  name: string;
  category: string;
  position?: string | null;
  positionOrder?: number | null;
  rankGrade?: string | null;
  rankGradeOrder?: number | null;
  tmtDate?: Date | string | null;
  birthYear?: number | null;
  sortOrder?: number | null;
}

function resolvePositionOrder(item: DukSortable): number {
  return resolvePositionOrderValue(
    item.position,
    item.positionOrder,
    item.category === 'pegawai' ? 'pegawai' : 'guru'
  );
}

function resolveRankGradeOrder(item: DukSortable): number {
  const stored = item.rankGradeOrder;
  if (typeof stored === 'number' && Number.isFinite(stored) && stored > 0) return stored;
  return parseRankGradeOrder(item.rankGrade);
}

function resolveTmtMs(item: DukSortable): number | null {
  const parsed = parseTmtDate(item.tmtDate);
  return parsed ? parsed.getTime() : null;
}

/**
 * Komparator DUK lengkap untuk `Array.prototype.sort`.
 *
 * Guru selalu di atas Pegawai. Dalam satu kategori, urutan mengikuti
 * jabatan struktural → golongan (tinggi dulu) → TMT (awal dulu) → usia → nama.
 */
export function compareStaffDuk(a: DukSortable, b: DukSortable): number {
  const posA = resolvePositionOrder(a);
  const posB = resolvePositionOrder(b);

  // 0. Pimpinan teratas (Kepala Sekolah = 1, Analis SDM = 2) selalu di posisi puncak
  //    (di atas Wakasek, Guru, & Pegawai) tanpa terpengaruh kategori guru/pegawai.
  const isTopA = posA <= 2;
  const isTopB = posB <= 2;
  if (isTopA !== isTopB) return isTopA ? -1 : 1;
  if (isTopA && isTopB && posA !== posB) return posA - posB;

  // 1. Kategori
  const catA = a.category === 'guru' ? 0 : 1;
  const catB = b.category === 'guru' ? 0 : 1;
  if (catA !== catB) return catA - catB;

  // 2. Jabatan struktural
  if (posA !== posB) return posA - posB;

  // 3. Golongan — angka lebih besar (lebih tinggi) tampil lebih dulu
  const rankA = resolveRankGradeOrder(a);
  const rankB = resolveRankGradeOrder(b);
  if (rankA !== rankB) {
    // Golongan tidak diketahui diletakkan setelah yang diketahui
    if (rankA === UNKNOWN_RANK_GRADE_ORDER) return 1;
    if (rankB === UNKNOWN_RANK_GRADE_ORDER) return -1;
    return rankB - rankA;
  }

  // 4. TMT — lebih awal tampil lebih dulu
  const tmtA = resolveTmtMs(a);
  const tmtB = resolveTmtMs(b);
  if (tmtA !== null && tmtB !== null) {
    if (tmtA !== tmtB) return tmtA - tmtB;
  } else if (tmtA !== null) {
    return -1;
  } else if (tmtB !== null) {
    return 1;
  }

  // 5. Usia — tahun lahir lebih kecil (lebih tua) tampil lebih dulu
  const yearA = typeof a.birthYear === 'number' ? a.birthYear : null;
  const yearB = typeof b.birthYear === 'number' ? b.birthYear : null;
  if (yearA !== null && yearB !== null) {
    if (yearA !== yearB) return yearA - yearB;
  } else if (yearA !== null) {
    return -1;
  } else if (yearB !== null) {
    return 1;
  }

  // 6. Urutan manual (cadangan) — hanya berlaku bila seluruh kriteria DUK seri
  const orderA = typeof a.sortOrder === 'number' ? a.sortOrder : 0;
  const orderB = typeof b.sortOrder === 'number' ? b.sortOrder : 0;
  if (orderA !== orderB) return orderA - orderB;

  // 7. Nama
  return a.name.localeCompare(b.name, 'id', { sensitivity: 'base' });
}

/** Ringkasan urutan untuk ditampilkan di UI admin. */
export const DUK_ORDER_SUMMARY = [
  'Kepala Sekolah',
  'Wakil Kepala Sekolah',
  'Kepala Tata Usaha / Kepala Urusan',
  'Kepala Laboratorium / Perpustakaan',
  'Guru / Pembina',
  'Tenaga Administrasi / Kependidikan',
  'Lainnya',
] as const;
