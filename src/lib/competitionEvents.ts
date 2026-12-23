import crypto from 'crypto';

export type EventFormFieldType =
  | 'short_text'
  | 'paragraph'
  | 'number'
  | 'dropdown'
  | 'radio'
  | 'checkbox'
  | 'date'
  | 'file'
  | 'section';

export interface EventFormField {
  id: string;
  type: EventFormFieldType;
  label: string;
  description?: string;
  placeholder?: string;
  required: boolean;
  options?: string[];
  acceptedFileTypes?: string[];
  maxFileSizeMb?: number;
}

export interface EventPaymentConfig {
  bankName: string;
  accountNumber: string;
  accountHolder: string;
  qrisImageUrl: string;
  notes: string;
}

export interface EventContactInfo {
  whatsapp: string;
  email: string;
  instagram: string;
  contactPerson: string;
  venue: string;
  eventDateText: string;
}

export interface CertificateFieldPlacement {
  key:
    | 'NAMA'
    | 'NISN'
    | 'NAMA_TIM'
    | 'ASAL_SEKOLAH'
    | 'CABANG_LOMBA'
    | 'PREDIKAT'
    | 'NO_SERTIFIKAT'
    | 'TANGGAL';
  label: string;
  enabled: boolean;
  xPct: number; // 0..100 dari kiri
  yPct: number; // 0..100 dari atas
  fontSize: number; // pt
  color: string; // hex #000000
  align: 'left' | 'center' | 'right';
  fontStyle: 'sans' | 'sans_bold' | 'serif' | 'serif_bold';
  prefix?: string;
  uppercase?: boolean;
}

export interface CertificateQrPlacement {
  enabled: boolean;
  xPct: number; // 0..100 dari kiri (titik pusat/kiri)
  yPct: number; // 0..100 dari atas
  sizeMm: number; // ukuran sisi QR dalam mm
  showCaption: boolean;
}

export type CertificateThemeAccent = 'navy_gold' | 'crimson_gold' | 'emerald_gold';

export interface CertificatePiagamMeta {
  titleText: string;
  letterNumber: string;
  eventDisplayTitle: string;
  issuedPlace: string;
  signerTitle: string;
  signerName: string;
  signerNip: string;
  electronicSignEnabled: boolean;
  showSchoolKop: boolean;
  themeAccent: CertificateThemeAccent;
  watermarkUrl: string;
  watermarkEnabled: boolean;
  watermarkOpacity: number;
}

export interface CertificateLayoutConfig {
  fields: CertificateFieldPlacement[];
  qr: CertificateQrPlacement;
  meta: CertificatePiagamMeta;
}

export const ALLOWED_FIELD_TYPES: EventFormFieldType[] = [
  'short_text',
  'paragraph',
  'number',
  'dropdown',
  'radio',
  'checkbox',
  'date',
  'file',
  'section',
];

export const DEFAULT_PAYMENT_CONFIG: EventPaymentConfig = {
  bankName: '',
  accountNumber: '',
  accountHolder: '',
  qrisImageUrl: '',
  notes: '',
};

export const DEFAULT_CONTACT_INFO: EventContactInfo = {
  whatsapp: '',
  email: '',
  instagram: '',
  contactPerson: '',
  venue: 'SMA Negeri 1 Gianyar',
  eventDateText: '',
};

export const DEFAULT_PIAGAM_META: CertificatePiagamMeta = {
  titleText: 'PIAGAM PENGHARGAAN',
  letterNumber: '',
  eventDisplayTitle: '',
  issuedPlace: 'Gianyar',
  signerTitle: 'KEPALA SEKOLAH',
  signerName: '',
  signerNip: '',
  electronicSignEnabled: true,
  showSchoolKop: true,
  themeAccent: 'navy_gold',
  watermarkUrl: '',
  watermarkEnabled: true,
  watermarkOpacity: 0.08,
};

export const DEFAULT_CERTIFICATE_LAYOUT: CertificateLayoutConfig = {
  fields: [
    {
      key: 'NO_SERTIFIKAT',
      label: 'Nomor Sertifikat',
      enabled: true,
      xPct: 50,
      yPct: 28,
      fontSize: 12,
      color: '#334155',
      align: 'center',
      fontStyle: 'sans',
      prefix: 'Nomor: ',
      uppercase: false,
    },
    {
      key: 'NAMA',
      label: 'Nama Peserta',
      enabled: true,
      xPct: 50,
      yPct: 45,
      fontSize: 28,
      color: '#0f294a',
      align: 'center',
      fontStyle: 'serif_bold',
      uppercase: true,
    },
    {
      key: 'ASAL_SEKOLAH',
      label: 'Asal Sekolah',
      enabled: true,
      xPct: 50,
      yPct: 53,
      fontSize: 14,
      color: '#1e293b',
      align: 'center',
      fontStyle: 'sans_bold',
      uppercase: false,
    },
    {
      key: 'PREDIKAT',
      label: 'Predikat / Gelar',
      enabled: true,
      xPct: 50,
      yPct: 62,
      fontSize: 18,
      color: '#b45309',
      align: 'center',
      fontStyle: 'sans_bold',
      prefix: 'Sebagai ',
      uppercase: false,
    },
    {
      key: 'CABANG_LOMBA',
      label: 'Cabang Lomba / Mapel',
      enabled: true,
      xPct: 50,
      yPct: 69,
      fontSize: 14,
      color: '#0f172a',
      align: 'center',
      fontStyle: 'sans',
      prefix: 'Bidang ',
      uppercase: false,
    },
    {
      key: 'NISN',
      label: 'NISN',
      enabled: false,
      xPct: 50,
      yPct: 58,
      fontSize: 11,
      color: '#475569',
      align: 'center',
      fontStyle: 'sans',
      prefix: 'NISN: ',
      uppercase: false,
    },
    {
      key: 'NAMA_TIM',
      label: 'Nama Tim',
      enabled: false,
      xPct: 50,
      yPct: 56,
      fontSize: 12,
      color: '#334155',
      align: 'center',
      fontStyle: 'sans',
      prefix: 'Tim: ',
      uppercase: false,
    },
    {
      key: 'TANGGAL',
      label: 'Tanggal Sertifikat',
      enabled: true,
      xPct: 50,
      yPct: 76,
      fontSize: 11,
      color: '#334155',
      align: 'center',
      fontStyle: 'sans',
      uppercase: false,
    },
  ],
  qr: {
    enabled: true,
    xPct: 88,
    yPct: 82,
    sizeMm: 22,
    showCaption: true,
  },
  meta: { ...DEFAULT_PIAGAM_META },
};

export const MACDOS_STARTER_FORM_FIELDS: EventFormField[] = [
  {
    id: 'sec_pendamping',
    type: 'section',
    label: 'Data Guru Pembina / Pendamping',
    description: 'Diisi jika peserta didampingi guru dari sekolah asal.',
    required: false,
  },
  {
    id: 'nama_pembina',
    type: 'short_text',
    label: 'Nama Guru Pembina / Pendamping',
    placeholder: 'Contoh: I Made Contoh, S.Pd.',
    required: false,
  },
  {
    id: 'wa_pembina',
    type: 'short_text',
    label: 'No. WhatsApp Guru Pembina',
    placeholder: '08xxxxxxxxxx',
    required: false,
  },
  {
    id: 'kartu_pelajar',
    type: 'file',
    label: 'Bukti Kartu Pelajar / Surat Keterangan Sekolah',
    description: 'Wajib diunggah. Format JPG, PNG, WebP, atau PDF (maks. 5 MB).',
    required: true,
    acceptedFileTypes: ['.jpg', '.jpeg', '.png', '.webp', '.pdf'],
    maxFileSizeMb: 5,
  },
  {
    id: 'bukti_twibbon',
    type: 'file',
    label: 'Bukti Unggah Twibbon / Share Pamflet (Opsional)',
    description: 'Screenshot unggahan twibbon / pamflet kegiatan di media sosial (JPG/PNG/WebP/PDF, maks. 5 MB).',
    required: false,
    acceptedFileTypes: ['.jpg', '.jpeg', '.png', '.webp', '.pdf'],
    maxFileSizeMb: 5,
  },
];

export function sanitizeEventSlug(input: string): string {
  return String(input || '')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 64);
}

export function sanitizeBranchCode(input: string): string {
  return String(input || '')
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]+/g, '')
    .slice(0, 24);
}

export function normalizeNisn(input: unknown): string {
  return String(input ?? '').replace(/\D+/g, '').slice(0, 20);
}

export function isValidNisn(nisn: string): boolean {
  return /^\d{10}$/.test(nisn);
}

export function normalizeBirthDate(input: unknown): string {
  const raw = String(input ?? '').trim();
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw);
  if (!m) return '';
  return `${m[1]}-${m[2]}-${m[3]}`;
}

export function isValidBirthDate(dateStr: string): boolean {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr);
  if (!m) return false;
  const year = Number(m[1]);
  const month = Number(m[2]);
  const day = Number(m[3]);
  const maxYear = new Date().getFullYear() - 4;
  if (year < 1990 || year > maxYear || month < 1 || month > 12 || day < 1 || day > 31) {
    return false;
  }
  const dt = new Date(Date.UTC(year, month - 1, day));
  return (
    dt.getUTCFullYear() === year &&
    dt.getUTCMonth() === month - 1 &&
    dt.getUTCDate() === day
  );
}

export function parseFormSchema(raw?: string | null): EventFormField[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item) => item && typeof item === 'object')
      .map((item, idx) => {
        const type = ALLOWED_FIELD_TYPES.includes(item.type)
          ? (item.type as EventFormFieldType)
          : 'short_text';
        const id = String(item.id || `field_${idx + 1}`)
          .trim()
          .replace(/[^a-zA-Z0-9_-]/g, '_')
          .slice(0, 60);
        const options = Array.isArray(item.options)
          ? item.options
              .map((o: unknown) => String(o ?? '').trim())
              .filter(Boolean)
              .slice(0, 50)
          : [];
        return {
          id: id || `field_${idx + 1}`,
          type,
          label: String(item.label || 'Pertanyaan').trim().slice(0, 200),
          description: String(item.description || '').trim().slice(0, 400),
          placeholder: String(item.placeholder || '').trim().slice(0, 160),
          required: type === 'section' ? false : Boolean(item.required),
          options,
          acceptedFileTypes: Array.isArray(item.acceptedFileTypes)
            ? item.acceptedFileTypes.map((e: unknown) => String(e).toLowerCase()).slice(0, 10)
            : ['.jpg', '.jpeg', '.png', '.webp', '.pdf'],
          maxFileSizeMb: Math.min(10, Math.max(1, Number(item.maxFileSizeMb) || 5)),
        };
      })
      .slice(0, 60);
  } catch {
    return [];
  }
}

export function parsePaymentConfig(raw?: string | null): EventPaymentConfig {
  if (!raw) return { ...DEFAULT_PAYMENT_CONFIG };
  try {
    const obj = JSON.parse(raw);
    return {
      bankName: String(obj?.bankName || '').trim().slice(0, 120),
      accountNumber: String(obj?.accountNumber || '').trim().slice(0, 80),
      accountHolder: String(obj?.accountHolder || '').trim().slice(0, 160),
      qrisImageUrl: String(obj?.qrisImageUrl || '').trim().slice(0, 500),
      notes: String(obj?.notes || '').trim().slice(0, 800),
    };
  } catch {
    return { ...DEFAULT_PAYMENT_CONFIG };
  }
}

export function parseContactInfo(raw?: string | null): EventContactInfo {
  if (!raw) return { ...DEFAULT_CONTACT_INFO };
  try {
    const obj = JSON.parse(raw);
    return {
      whatsapp: String(obj?.whatsapp || '').trim().slice(0, 64),
      email: String(obj?.email || '').trim().slice(0, 160),
      instagram: String(obj?.instagram || '').trim().slice(0, 120),
      contactPerson: String(obj?.contactPerson || '').trim().slice(0, 120),
      venue: String(obj?.venue || 'SMA Negeri 1 Gianyar').trim().slice(0, 200),
      eventDateText: String(obj?.eventDateText || '').trim().slice(0, 160),
    };
  } catch {
    return { ...DEFAULT_CONTACT_INFO };
  }
}

export function parseCertificateLayout(raw?: string | null): CertificateLayoutConfig {
  if (!raw) return structuredClone(DEFAULT_CERTIFICATE_LAYOUT);
  try {
    const obj = JSON.parse(raw);
    const defaultByKey = new Map(DEFAULT_CERTIFICATE_LAYOUT.fields.map((f) => [f.key, f]));
    const rawFields = Array.isArray(obj?.fields) ? obj.fields : [];
    const fields: CertificateFieldPlacement[] = [];
    const seen = new Set<string>();

    for (const item of rawFields) {
      if (!item || !defaultByKey.has(item.key) || seen.has(item.key)) continue;
      seen.add(item.key);
      const base = defaultByKey.get(item.key)!;
      fields.push({
        key: base.key,
        label: base.label,
        enabled: Boolean(item.enabled),
        xPct: clampNum(Number(item.xPct), 0, 100, base.xPct),
        yPct: clampNum(Number(item.yPct), 0, 100, base.yPct),
        fontSize: clampNum(Number(item.fontSize), 7, 72, base.fontSize),
        color: /^#[0-9a-fA-F]{6}$/.test(String(item.color || '')) ? String(item.color) : base.color,
        align: ['left', 'center', 'right'].includes(item.align) ? item.align : base.align,
        fontStyle: ['sans', 'sans_bold', 'serif', 'serif_bold'].includes(item.fontStyle)
          ? item.fontStyle
          : base.fontStyle,
        prefix: typeof item.prefix === 'string' ? item.prefix.slice(0, 40) : base.prefix || '',
        uppercase: Boolean(item.uppercase),
      });
    }

    for (const base of DEFAULT_CERTIFICATE_LAYOUT.fields) {
      if (!seen.has(base.key)) {
        fields.push({ ...base });
      }
    }

    const qrRaw = obj?.qr || {};
    const metaRaw = obj?.meta || {};
    const themeAccent: CertificateThemeAccent = ['navy_gold', 'crimson_gold', 'emerald_gold'].includes(
      metaRaw.themeAccent
    )
      ? metaRaw.themeAccent
      : DEFAULT_PIAGAM_META.themeAccent;

    return {
      fields,
      qr: {
        enabled: qrRaw.enabled !== undefined ? Boolean(qrRaw.enabled) : true,
        xPct: clampNum(Number(qrRaw.xPct), 5, 95, DEFAULT_CERTIFICATE_LAYOUT.qr.xPct),
        yPct: clampNum(Number(qrRaw.yPct), 5, 95, DEFAULT_CERTIFICATE_LAYOUT.qr.yPct),
        sizeMm: clampNum(Number(qrRaw.sizeMm), 12, 45, DEFAULT_CERTIFICATE_LAYOUT.qr.sizeMm),
        showCaption: qrRaw.showCaption !== undefined ? Boolean(qrRaw.showCaption) : true,
      },
      meta: {
        titleText:
          String(metaRaw.titleText || DEFAULT_PIAGAM_META.titleText)
            .trim()
            .slice(0, 80) || DEFAULT_PIAGAM_META.titleText,
        letterNumber: String(metaRaw.letterNumber || '').trim().slice(0, 160),
        eventDisplayTitle: String(metaRaw.eventDisplayTitle || '').trim().slice(0, 180),
        issuedPlace:
          String(metaRaw.issuedPlace || DEFAULT_PIAGAM_META.issuedPlace)
            .trim()
            .slice(0, 80) || DEFAULT_PIAGAM_META.issuedPlace,
        signerTitle:
          String(metaRaw.signerTitle || DEFAULT_PIAGAM_META.signerTitle)
            .trim()
            .slice(0, 80) || DEFAULT_PIAGAM_META.signerTitle,
        signerName: String(metaRaw.signerName || '').trim().slice(0, 160),
        signerNip: String(metaRaw.signerNip || '').trim().slice(0, 64),
        electronicSignEnabled:
          metaRaw.electronicSignEnabled !== undefined
            ? Boolean(metaRaw.electronicSignEnabled)
            : true,
        showSchoolKop:
          metaRaw.showSchoolKop !== undefined ? Boolean(metaRaw.showSchoolKop) : true,
        themeAccent,
        watermarkUrl:
          typeof metaRaw.watermarkUrl === 'string' &&
          (metaRaw.watermarkUrl.startsWith('/uploads/') ||
            metaRaw.watermarkUrl.startsWith('/images/'))
            ? metaRaw.watermarkUrl.trim().slice(0, 500)
            : '',
        watermarkEnabled:
          metaRaw.watermarkEnabled !== undefined ? Boolean(metaRaw.watermarkEnabled) : true,
        watermarkOpacity: clampNum(
          Number(metaRaw.watermarkOpacity),
          0.02,
          0.35,
          DEFAULT_PIAGAM_META.watermarkOpacity
        ),
      },
    };
  } catch {
    return structuredClone(DEFAULT_CERTIFICATE_LAYOUT);
  }
}

function clampNum(val: number, min: number, max: number, fallback: number): number {
  if (!Number.isFinite(val)) return fallback;
  return Math.min(max, Math.max(min, val));
}

export function parseAnswersMap(raw?: string | null): Record<string, string | string[]> {
  if (!raw) return {};
  try {
    const obj = JSON.parse(raw);
    if (!obj || typeof obj !== 'object' || Array.isArray(obj)) return {};
    return obj as Record<string, string | string[]>;
  } catch {
    return {};
  }
}

/**
 * Validasi jawaban form dinamis terhadap schema form builder kegiatan.
 */
export function validateCustomAnswers(
  schema: EventFormField[],
  rawAnswers: unknown
): { ok: true; answers: Record<string, string | string[]> } | { ok: false; error: string } {
  const input =
    rawAnswers && typeof rawAnswers === 'object' && !Array.isArray(rawAnswers)
      ? (rawAnswers as Record<string, unknown>)
      : {};
  const sanitized: Record<string, string | string[]> = {};

  for (const field of schema) {
    if (field.type === 'section') continue;
    const rawVal = input[field.id];

    if (field.type === 'checkbox') {
      const arr = Array.isArray(rawVal)
        ? rawVal.map((v) => String(v ?? '').trim()).filter(Boolean)
        : [];
      const allowed = new Set(field.options || []);
      const validItems = allowed.size > 0 ? arr.filter((v) => allowed.has(v)) : arr;
      if (field.required && validItems.length === 0) {
        return { ok: false, error: `Kolom "${field.label}" wajib dipilih minimal satu.` };
      }
      sanitized[field.id] = validItems;
      continue;
    }

    const strVal = String(rawVal ?? '').trim();
    if (field.required && !strVal) {
      return {
        ok: false,
        error:
          field.type === 'file'
            ? `Berkas "${field.label}" wajib diunggah.`
            : `Kolom "${field.label}" wajib diisi.`,
      };
    }
    if (!strVal) {
      sanitized[field.id] = '';
      continue;
    }

    if (field.type === 'number' && Number.isNaN(Number(strVal))) {
      return { ok: false, error: `Kolom "${field.label}" harus berupa angka.` };
    }
    if ((field.type === 'dropdown' || field.type === 'radio') && field.options?.length) {
      if (!field.options.includes(strVal)) {
        return { ok: false, error: `Pilihan untuk "${field.label}" tidak valid.` };
      }
    }
    if (field.type === 'file') {
      if (!strVal.startsWith('/uploads/events/')) {
        return { ok: false, error: `Lampiran untuk "${field.label}" tidak valid.` };
      }
    }

    sanitized[field.id] = strVal.slice(0, 2000);
  }

  return { ok: true, answers: sanitized };
}

export function isRegistrationCurrentlyOpen(event: {
  isActive: boolean;
  registrationOpen: boolean;
  registrationStart?: Date | string | null;
  registrationEnd?: Date | string | null;
}): { open: boolean; reason: string } {
  if (!event.isActive) {
    return { open: false, reason: 'Kegiatan sedang tidak aktif.' };
  }
  if (!event.registrationOpen) {
    return { open: false, reason: 'Pendaftaran kegiatan sedang ditutup oleh panitia.' };
  }
  const now = Date.now();
  if (event.registrationStart) {
    const startMs = new Date(event.registrationStart).getTime();
    if (!Number.isNaN(startMs) && now < startMs) {
      return { open: false, reason: 'Pendaftaran belum dibuka sesuai jadwal.' };
    }
  }
  if (event.registrationEnd) {
    const endMs = new Date(event.registrationEnd).getTime();
    if (!Number.isNaN(endMs) && now > endMs) {
      return { open: false, reason: 'Batas waktu pendaftaran telah berakhir.' };
    }
  }
  return { open: true, reason: '' };
}

export function generateRegistrationNo(eventSlug: string, branchCode: string, seqHint: number): string {
  const evPart = sanitizeEventSlug(eventSlug).replace(/-/g, '').toUpperCase().slice(0, 8) || 'EVT';
  const brPart = sanitizeBranchCode(branchCode).slice(0, 6) || 'LMB';
  const numPart = String(Math.max(1, seqHint)).padStart(3, '0');
  const rand = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `${evPart}-${brPart}-${numPart}-${rand}`;
}

export function generateCertificateCode(): string {
  return `CRT-${crypto.randomBytes(8).toString('hex').toUpperCase()}`;
}

export function formatCertificateNumber(
  prefix: string,
  branchCode: string,
  year: number,
  seq: number
): string {
  const cleanPrefix = String(prefix || 'CERT').trim().replace(/\s+/g, '') || 'CERT';
  const cleanCode = sanitizeBranchCode(branchCode) || 'UMUM';
  return `${String(seq).padStart(3, '0')}/${cleanPrefix}-${cleanCode}/SMAN1GYR/${year}`;
}

/**
 * Generator kredensial akun Moodle & Cohort sesuai standar EXAM DOSMAN + kebijakan password Moodle:
 * - Username: huruf kecil [a-z0-9_], unik per kegiatan + cabang + NISN
 * - Password: 10 karakter (Huruf Besar, huruf kecil, angka 2-9, simbol * # @ !),
 *   bebas karakter rancu (0/O/1/l/I) dan bebas titik dua (:) agar 100% kompatibel dengan QR Scanner EXAM DOSMAN.
 * - Cohort ID: kode unik per kegiatan + tahun + cabang + jenjang (siap pakai di kolom `cohort1` Upload Users Moodle).
 */
export function generateMoodleUsername(
  eventSlug: string,
  branchCode: string,
  nisn: string
): string {
  const evPart = sanitizeEventSlug(eventSlug).replace(/[^a-z0-9]+/g, '').slice(0, 10) || 'evt';
  const brPart = String(branchCode || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '')
    .slice(0, 8) || 'lmb';
  const nisnPart = normalizeNisn(nisn).slice(0, 10);
  return `${evPart}_${brPart}_${nisnPart}`.slice(0, 48);
}

export function generateMoodlePassword(): string {
  const upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ'; // tanpa I, O
  const lower = 'abcdefghjkmnpqrstuvwxyz'; // tanpa i, l, o
  const digits = '23456789'; // tanpa 0, 1
  const specials = '*#@!'; // tanpa ':' agar aman untuk payload QR DOSMAN_LOGIN:user:pass:name

  const pick = (chars: string) => chars[crypto.randomInt(0, chars.length)];
  return [
    pick(upper),
    pick(lower),
    pick(lower),
    pick(digits),
    pick(digits),
    pick(specials),
    pick(upper),
    pick(upper),
    pick(digits),
    pick(digits),
  ].join('');
}

export function generateMoodleCohortId(
  eventSlug: string,
  eventYear: number,
  branchCode: string,
  branchLevel: string
): string {
  const evPart =
    sanitizeEventSlug(eventSlug).replace(/[^a-z0-9]+/g, '').toUpperCase().slice(0, 12) || 'EVENT';
  const brPart = sanitizeBranchCode(branchCode).slice(0, 12) || 'UMUM';
  const lvlPart = String(branchLevel || '')
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '')
    .slice(0, 8);
  return [evPart + String(eventYear || ''), brPart, lvlPart].filter(Boolean).join('-').slice(0, 80);
}

export function splitFullNameForMoodle(
  fullName: string,
  fallbackLastName: string
): { firstname: string; lastname: string } {
  const parts = String(fullName || '')
    .trim()
    .replace(/\s+/g, ' ')
    .split(' ')
    .filter(Boolean);
  if (parts.length === 0) {
    return { firstname: 'Peserta', lastname: fallbackLastName || 'DOSMAN' };
  }
  if (parts.length === 1) {
    return {
      firstname: parts[0],
      lastname: String(fallbackLastName || 'Peserta').trim().slice(0, 64) || 'Peserta',
    };
  }
  return {
    firstname: parts.slice(0, -1).join(' '),
    lastname: parts[parts.length - 1],
  };
}

export function csvEscape(value: unknown): string {
  const raw = Array.isArray(value) ? value.join('; ') : String(value ?? '');
  const safe = /^[=+\-@\t\r]/.test(raw) ? `'${raw}` : raw;
  if (/[",\r\n]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}
