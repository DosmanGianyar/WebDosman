const WITA_TIMEZONE = 'Asia/Makassar';

const MONTHS_FULL = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

const MONTHS_SHORT = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'Mei',
  'Jun',
  'Jul',
  'Agu',
  'Sep',
  'Okt',
  'Nov',
  'Des',
];

function getWitaDateParts(date: Date): { year: number; month: number; day: number } {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone: WITA_TIMEZONE,
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
  }).formatToParts(date);

  let year = date.getUTCFullYear();
  let month = date.getUTCMonth() + 1;
  let day = date.getUTCDate();

  for (const part of parts) {
    if (part.type === 'year') year = Number(part.value);
    if (part.type === 'month') month = Number(part.value);
    if (part.type === 'day') day = Number(part.value);
  }

  return { year, month, day };
}

/**
 * Mengembalikan tanggal hari ini format YYYY-MM-DD sesuai zona waktu WITA (Asia/Makassar).
 */
export function getTodayDateInput(): string {
  const { year, month, day } = getWitaDateParts(new Date());
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

/**
 * Mengonversi nilai ISO date/Date menjadi format YYYY-MM-DD untuk <input type="date">.
 */
export function toDateInputValue(isoOrDate?: string | Date | null): string {
  if (!isoOrDate) return '';
  if (typeof isoOrDate === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(isoOrDate.trim())) {
    return isoOrDate.trim();
  }
  const date = isoOrDate instanceof Date ? isoOrDate : new Date(isoOrDate);
  if (Number.isNaN(date.getTime())) return '';
  const { year, month, day } = getWitaDateParts(date);
  return `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

/**
 * Memeriksa apakah input tanggal kosong/valid (YYYY-MM-DD atau ISO string valid).
 */
export function isValidEventDateInput(input?: string | null): boolean {
  if (input === undefined || input === null) return true;
  const trimmed = String(input).trim();
  if (!trimmed) return true;
  return parseEventDateInput(trimmed) !== null;
}

/**
 * Mem-parse input YYYY-MM-DD sebagai tengah hari WITA (+08:00) agar tidak bergeser hari akibat konversi UTC.
 */
export function parseEventDateInput(input?: string | null): Date | null {
  if (!input) return null;
  const trimmed = String(input).trim();
  if (!trimmed) return null;

  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    const parsed = new Date(`${trimmed}T12:00:00+08:00`);
    if (Number.isNaN(parsed.getTime())) return null;
    // Tolak tanggal kalender tidak valid seperti 2026-02-31 yang roll-over ke bulan berikutnya
    return toDateInputValue(parsed) === trimmed ? parsed : null;
  }

  const parsed = new Date(trimmed);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

/**
 * Memformat tanggal atau rentang tanggal kegiatan (Dari–Sampai) dalam Bahasa Indonesia.
 */
export function formatEventDateRange(
  startIso?: string | null,
  endIso?: string | null,
  fallbackIso?: string | null
): string {
  const effectiveStart = startIso || fallbackIso;
  if (!effectiveStart) return '';

  const startDate = parseEventDateInput(effectiveStart);
  if (!startDate) return String(effectiveStart);

  const s = getWitaDateParts(startDate);
  const endDate = endIso ? parseEventDateInput(endIso) : null;

  if (!endDate) {
    return `${s.day} ${MONTHS_FULL[s.month - 1]} ${s.year}`;
  }

  const e = getWitaDateParts(endDate);
  if (s.year === e.year && s.month === e.month && s.day === e.day) {
    return `${s.day} ${MONTHS_FULL[s.month - 1]} ${s.year}`;
  }
  if (s.year === e.year && s.month === e.month) {
    return `${s.day}–${e.day} ${MONTHS_FULL[s.month - 1]} ${s.year}`;
  }
  if (s.year === e.year) {
    return `${s.day} ${MONTHS_SHORT[s.month - 1]} – ${e.day} ${MONTHS_SHORT[e.month - 1]} ${s.year}`;
  }
  return `${s.day} ${MONTHS_SHORT[s.month - 1]} ${s.year} – ${e.day} ${MONTHS_SHORT[e.month - 1]} ${e.year}`;
}

export function getEffectivePostTime(post: {
  eventStartDate?: string | null;
  publishedAt: string;
}): number {
  const primary = post.eventStartDate ? Date.parse(post.eventStartDate) : Number.NaN;
  if (!Number.isNaN(primary)) return primary;
  const fallback = Date.parse(post.publishedAt);
  return Number.isNaN(fallback) ? 0 : fallback;
}

export function comparePostsByEventDate<
  T extends { eventStartDate?: string | null; publishedAt: string },
>(a: T, b: T): number {
  const diff = getEffectivePostTime(b) - getEffectivePostTime(a);
  if (diff !== 0) return diff;
  const pubA = Date.parse(a.publishedAt) || 0;
  const pubB = Date.parse(b.publishedAt) || 0;
  return pubB - pubA;
}
