import crypto from 'crypto';
import fs from 'fs/promises';
import path from 'path';

const DEV_FALLBACK_SECRET = 'dosman-dev-only-session-secret-do-not-use-in-production-32bytes';

function getSigningKey(): Buffer {
  const raw = String(process.env.SESSION_SECRET || '').trim();
  const base =
    raw.length >= 32
      ? raw
      : process.env.NODE_ENV === 'production'
        ? (() => {
            throw new Error('SESSION_SECRET wajib diatur minimal 32 karakter di produksi.');
          })()
        : DEV_FALLBACK_SECRET;
  // Domain-separated HMAC key agar terpisah dari kunci iron-session
  return crypto.createHash('sha256').update(`dosman-event-hmac-v1:${base}`).digest();
}

function signPayload(encodedPayload: string): string {
  return crypto
    .createHmac('sha256', getSigningKey())
    .update(encodedPayload)
    .digest('base64url');
}

function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  return bufA.length === bufB.length && crypto.timingSafeEqual(bufA, bufB);
}

export type SignedEventAction = 'proof' | 'certificate' | 'payment_upload';

export interface SignedEventTokenPayload {
  a: SignedEventAction;
  s: string; // event slug
  n: string; // nisn
  r: string; // registrationNo
  id: number; // registrationId
  exp: number; // unix seconds
}

/**
 * Membuat token HMAC-SHA256 bertanda waktu untuk URL unduhan/aksi publik kegiatan.
 * Tidak dapat ditebak atau dimodifikasi (256-bit HMAC signature).
 */
export function createSignedEventToken(
  input: {
    action: SignedEventAction;
    slug: string;
    nisn: string;
    regNo: string;
    regId: number;
  },
  ttlSeconds = 60 * 60 * 2 // berlaku 2 jam
): string {
  const payload: SignedEventTokenPayload = {
    a: input.action,
    s: String(input.slug || '').trim().toLowerCase(),
    n: String(input.nisn || '').trim(),
    r: String(input.regNo || '').trim(),
    id: input.regId,
    exp: Math.floor(Date.now() / 1000) + ttlSeconds,
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = signPayload(encoded);
  return `${encoded}.${sig}`;
}

export function verifySignedEventToken(
  token: string | null | undefined,
  expected: { action: SignedEventAction; slug: string }
): SignedEventTokenPayload | null {
  const raw = String(token || '').trim();
  const dotIdx = raw.indexOf('.');
  if (dotIdx <= 0 || dotIdx === raw.length - 1) return null;

  const encoded = raw.slice(0, dotIdx);
  const providedSig = raw.slice(dotIdx + 1);
  const expectedSig = signPayload(encoded);
  if (!safeEqual(providedSig, expectedSig)) return null;

  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, 'base64url').toString('utf8')
    ) as SignedEventTokenPayload;
    if (!parsed || typeof parsed !== 'object') return null;
    if (parsed.a !== expected.action) return null;
    if (parsed.s !== String(expected.slug || '').trim().toLowerCase()) return null;
    if (!Number.isInteger(parsed.id) || parsed.id < 1) return null;
    if (typeof parsed.exp !== 'number' || parsed.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export interface SignedUploadTokenPayload {
  a: 'uploaded_file';
  s: string;
  k: 'photo' | 'payment' | 'attachment';
  u: string;
  exp: number;
}

export function createSignedUploadToken(
  input: {
    slug: string;
    kind: 'photo' | 'payment' | 'attachment';
    url: string;
  },
  ttlSeconds = 60 * 60 * 2
): string {
  const payload: SignedUploadTokenPayload = {
    a: 'uploaded_file',
    s: String(input.slug || '').trim().toLowerCase(),
    k: input.kind,
    u: input.url,
    exp: Math.floor(Date.now() / 1000) + ttlSeconds,
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  const sig = signPayload(encoded);
  return `${encoded}.${sig}`;
}

export function verifySignedUploadToken(
  token: string | null | undefined,
  expected: { slug: string; kind: 'photo' | 'payment' | 'attachment'; url: string }
): boolean {
  const raw = String(token || '').trim();
  const dotIdx = raw.indexOf('.');
  if (dotIdx <= 0 || dotIdx === raw.length - 1) return false;

  const encoded = raw.slice(0, dotIdx);
  const providedSig = raw.slice(dotIdx + 1);
  const expectedSig = signPayload(encoded);
  if (!safeEqual(providedSig, expectedSig)) return false;

  try {
    const parsed = JSON.parse(
      Buffer.from(encoded, 'base64url').toString('utf8')
    ) as SignedUploadTokenPayload;
    if (!parsed || parsed.a !== 'uploaded_file') return false;
    if (parsed.s !== String(expected.slug || '').trim().toLowerCase()) return false;
    if (parsed.k !== expected.kind) return false;
    if (parsed.u !== expected.url) return false;
    if (typeof parsed.exp !== 'number' || parsed.exp < Math.floor(Date.now() / 1000)) {
      return false;
    }
    return true;
  } catch {
    return false;
  }
}

/**
 * Memastikan path file unggahan peserta benar-benar berada di dalam direktori upload kegiatan
 * dan fisiknya ada di disk (mencegah path traversal & URL palsu).
 */
export async function assertUploadedEventFileExists(
  assetUrl: string,
  slug: string,
  kind: 'photo' | 'payment' | 'attachment'
): Promise<boolean> {
  const cleanSlug = String(slug || '').trim().toLowerCase();
  const expectedPrefix = `/uploads/events/${cleanSlug}/submissions/${kind}/`;
  if (!assetUrl || !assetUrl.startsWith(expectedPrefix)) return false;

  const fileName = assetUrl.slice(expectedPrefix.length);
  if (!/^[a-z0-9._-]+$/i.test(fileName) || fileName.includes('..')) {
    return false;
  }

  const uploadRoot = process.env.UPLOAD_DIR || path.join(process.cwd(), 'public', 'uploads');
  const expectedDir = path.resolve(uploadRoot, 'events', cleanSlug, 'submissions', kind);
  const resolved = path.resolve(expectedDir, fileName);
  if (!resolved.startsWith(expectedDir + path.sep)) return false;

  try {
    const st = await fs.stat(resolved);
    return st.isFile() && st.size > 0;
  } catch {
    return false;
  }
}
