import fs from 'fs/promises';
import path from 'path';
import crypto from 'crypto';
import sharp from 'sharp';
import { normalizeStaffName } from '@/lib/staff';

export const SIMAK_STUDENT_PHOTO_PREFIX = '/uploads/simak-students/';

export interface SimakStudentPhotoRef {
  external_id: string;
  name?: string;
  photo_key?: string | null;
  photo_url?: string | null;
}

export function normalizeStudentPhotoNameKey(name?: string | null): string {
  return normalizeStaffName(String(name || '')).replace(/\s+/g, '');
}

/**
 * Mengembalikan true jika URL foto adalah hasil unduhan otomatis dari SIMAK.
 */
export function isSimakSyncedStudentPhoto(url?: string | null): boolean {
  const clean = String(url || '').trim();
  return clean.startsWith(SIMAK_STUDENT_PHOTO_PREFIX);
}

/**
 * Mengembalikan true jika foto sudah diisi secara manual di Web (bukan kosong & bukan hasil sync SIMAK).
 * Foto manual dari Web selalu diprioritaskan dan tidak boleh ditimpa saat sinkronisasi ulang.
 */
export function isManualWebPhoto(url?: string | null): boolean {
  const clean = String(url || '').trim();
  return clean.length > 0 && !isSimakSyncedStudentPhoto(clean);
}

/**
 * Mengunduh & menyimpan foto siswa dari SIMAK ke `/uploads/simak-students/`.
 * Menggunakan cache file lokal berdasarkan external_id + hash photo_key sehingga sinkron ulang cepat.
 */
export async function downloadAndSaveSimakStudentPhoto(
  photoUrl: string,
  externalId: string,
  photoKey: string,
  memoryCache?: Map<string, string | null>
): Promise<string | null> {
  const cleanUrl = String(photoUrl || '').trim();
  const cleanId = String(externalId || '').trim();
  const cleanKey = String(photoKey || cleanUrl).trim();
  if (!cleanUrl || !cleanId || !cleanKey) return null;

  const shortHash = crypto.createHash('sha1').update(cleanKey).digest('hex').slice(0, 8);
  const safeId = cleanId.replace(/[^a-zA-Z0-9_-]/g, '') || 'student';
  const fileName = `simak-student-${safeId}-${shortHash}.webp`;
  const publicUrl = `${SIMAK_STUDENT_PHOTO_PREFIX}${fileName}`;

  if (memoryCache && memoryCache.has(publicUrl)) {
    return memoryCache.get(publicUrl) ?? null;
  }

  try {
    const uploadRoot = process.env.UPLOAD_DIR || path.join(process.cwd(), 'public', 'uploads');
    const targetDir = path.join(uploadRoot, 'simak-students');
    const targetPath = path.join(targetDir, fileName);

    // Jika file versi yang sama sudah pernah diunduh, langsung pakai tanpa unduh ulang
    try {
      await fs.access(targetPath);
      memoryCache?.set(publicUrl, publicUrl);
      return publicUrl;
    } catch {
      // lanjut unduh
    }

    const res = await fetch(cleanUrl, {
      cache: 'no-store',
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) {
      memoryCache?.set(publicUrl, null);
      return null;
    }

    const contentType = res.headers.get('content-type') || '';
    if (!contentType.startsWith('image/')) {
      memoryCache?.set(publicUrl, null);
      return null;
    }

    const arrayBuf = await res.arrayBuffer();
    if (arrayBuf.byteLength === 0 || arrayBuf.byteLength > 8 * 1024 * 1024) {
      memoryCache?.set(publicUrl, null);
      return null;
    }

    await fs.mkdir(targetDir, { recursive: true });

    const outBuffer = await sharp(Buffer.from(arrayBuf))
      .rotate()
      .resize({ width: 512, height: 512, fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 84 })
      .toBuffer();

    await fs.writeFile(targetPath, outBuffer);
    memoryCache?.set(publicUrl, publicUrl);
    return publicUrl;
  } catch (err) {
    console.warn(`Gagal mengunduh foto siswa SIMAK ID ${externalId}:`, err);
    memoryCache?.set(publicUrl, null);
    return null;
  }
}

/**
 * Menentukan foto akhir untuk siswa:
 * 1. Jika sudah ada foto manual yang diunggah lewat Web, SELALU pertahankan foto manual Web.
 * 2. Jika belum ada foto manual (kosong atau masih foto sinkron SIMAK), gunakan foto terbaru dari SIMAK.
 */
export async function resolveStudentPhotoWithManualPriority(params: {
  existingPhotoUrl?: string | null;
  simakPhoto?: SimakStudentPhotoRef | null;
  memoryCache?: Map<string, string | null>;
}): Promise<string> {
  const existing = String(params.existingPhotoUrl || '').trim();
  if (isManualWebPhoto(existing)) {
    return existing;
  }

  const ref = params.simakPhoto;
  if (ref && ref.photo_url && ref.external_id) {
    const saved = await downloadAndSaveSimakStudentPhoto(
      ref.photo_url,
      ref.external_id,
      ref.photo_key || ref.photo_url,
      params.memoryCache
    );
    if (saved) return saved;
  }

  return existing;
}
