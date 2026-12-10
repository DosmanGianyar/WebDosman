import fs from 'fs/promises';
import path from 'path';
import crypto from 'crypto';
import sharp from 'sharp';
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';
import { canManageGlobalAdmin } from '@/lib/roles';
import { isLocalFallbackMode, readLocalStore, writeLocalStore } from '@/lib/localStore';
import { buildSimakApiUrl } from '@/lib/simak';
import { ensureLegacyStaffSeeded, findBestUnlinkedMatch, type StaffCategory } from '@/lib/staff';

interface SimakStaffItem {
  external_id: string;
  name: string;
  category: StaffCategory;
  subject?: string | null;
  position?: string | null;
  photo_key?: string | null;
  photo_url?: string | null;
}

interface SimakStaffPayload {
  staff: SimakStaffItem[];
  synced_at?: string;
}

const MAX_ATTEMPTS = 3;
const TIMEOUT_MS = 15_000;

function isValidStaffPayload(value: unknown): value is SimakStaffPayload {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const obj = value as Record<string, unknown>;
  if (!Array.isArray(obj.staff)) return false;
  return obj.staff.every((item) => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) return false;
    const row = item as Record<string, unknown>;
    return (
      typeof row.external_id === 'string' &&
      row.external_id.trim().length > 0 &&
      typeof row.name === 'string' &&
      row.name.trim().length > 0 &&
      (row.category === 'guru' || row.category === 'pegawai')
    );
  });
}

async function fetchSimakStaff(baseUrl: string, apiKey: string): Promise<Response> {
  const url = buildSimakApiUrl('/v1/integration/web-dosman/staff', baseUrl);
  let lastError: unknown;

  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    try {
      const response = await fetch(url, {
        headers: { 'X-Integration-Key': apiKey },
        cache: 'no-store',
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      if ((response.status === 429 || response.status >= 500) && attempt < MAX_ATTEMPTS - 1) {
        await new Promise((r) => setTimeout(r, 300 * 2 ** attempt));
        continue;
      }
      return response;
    } catch (err) {
      lastError = err;
      if (attempt < MAX_ATTEMPTS - 1) {
        await new Promise((r) => setTimeout(r, 300 * 2 ** attempt));
      }
    }
  }

  throw new Error(lastError instanceof Error ? lastError.message : 'SIMAK tidak merespons');
}

async function downloadAndSaveStaffPhoto(
  photoUrl: string,
  externalId: string,
  photoKey: string
): Promise<string | null> {
  try {
    const res = await fetch(photoUrl, {
      cache: 'no-store',
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) return null;

    const contentType = res.headers.get('content-type') || '';
    if (!contentType.startsWith('image/')) return null;

    const arrayBuf = await res.arrayBuffer();
    if (arrayBuf.byteLength === 0 || arrayBuf.byteLength > 10 * 1024 * 1024) return null;

    const uploadRoot = process.env.UPLOAD_DIR || path.join(process.cwd(), 'public', 'uploads');
    const targetDir = path.join(uploadRoot, 'staff');
    await fs.mkdir(targetDir, { recursive: true });

    const outBuffer = await sharp(Buffer.from(arrayBuf))
      .rotate()
      .resize({ width: 720, height: 960, fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 82 })
      .toBuffer();

    const shortHash = crypto.createHash('sha1').update(photoKey).digest('hex').slice(0, 8);
    const safeId = externalId.replace(/[^a-zA-Z0-9_-]/g, '');
    const fileName = `simak-${safeId}-${shortHash}.webp`;
    await fs.writeFile(path.join(targetDir, fileName), outBuffer);

    return `/uploads/staff/${fileName}`;
  } catch (err) {
    console.warn(`Gagal mengunduh foto SIMAK untuk ID ${externalId}:`, err);
    return null;
  }
}

export async function POST() {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!canManageGlobalAdmin(admin.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const baseUrl = String(process.env.SIMAK_API_BASE_URL || '').trim();
  const apiKey = String(process.env.SIMAK_API_KEY || '').trim();
  if (!baseUrl || !apiKey) {
    return NextResponse.json(
      { error: 'Konfigurasi SIMAK_API_BASE_URL atau SIMAK_API_KEY belum tersedia di server.' },
      { status: 503 }
    );
  }

  await ensureLegacyStaffSeeded();

  try {
    const response = await fetchSimakStaff(baseUrl, apiKey);
    if (!response.ok) {
      return NextResponse.json(
        { error: `Permintaan data guru/pegawai ke SIMAK ditolak (HTTP ${response.status}). Pastikan endpoint /v1/integration/web-dosman/staff sudah aktif di SIMAK.` },
        { status: 502 }
      );
    }

    let body: unknown;
    try {
      body = await response.json();
    } catch {
      return NextResponse.json({ error: 'Respons SIMAK bukan JSON yang valid' }, { status: 502 });
    }

    if (!isValidStaffPayload(body)) {
      return NextResponse.json({ error: 'Struktur respons data guru/pegawai dari SIMAK tidak valid' }, { status: 502 });
    }

    const simakList = body.staff;
    if (simakList.length === 0) {
      return NextResponse.json(
        { error: 'SIMAK mengembalikan 0 data guru/pegawai. Sinkronisasi dibatalkan demi keamanan agar data lama tidak otomatis dipensiunkan.' },
        { status: 422 }
      );
    }

    const syncedAt = new Date();
    const seenSimakIds = new Set<string>();
    let created = 0;
    let updated = 0;
    let retired = 0;
    let reactivated = 0;
    let photosUpdated = 0;

    if (isLocalFallbackMode()) {
      const store = readLocalStore();
      const list = [...(store.staffProfiles || [])];
      const nowIso = syncedAt.toISOString();

      for (const item of simakList) {
        const extId = item.external_id.trim();
        seenSimakIds.add(extId);
        const photoKey = String(item.photo_key || '').trim();
        const photoUrlFromSimak = String(item.photo_url || '').trim();
        const subjectText = String(item.subject || item.position || '').trim();

        let target = list.find((s) => s.simakUserId === extId) || null;
        if (!target) {
          target = findBestUnlinkedMatch(list, item.name, item.category);
        }

        // Aturan foto: jika SIMAK ada foto -> ganti dengan foto terbaru; jika SIMAK tidak isi foto -> pertahankan foto lama
        let nextPhotoUrl = target?.photoUrl || '';
        let nextPhotoKey = target?.simakPhotoKey || '';

        if (photoKey && photoUrlFromSimak) {
          if (!target || target.simakPhotoKey !== photoKey || !target.photoUrl) {
            const saved = await downloadAndSaveStaffPhoto(photoUrlFromSimak, extId, photoKey);
            if (saved) {
              nextPhotoUrl = saved;
              nextPhotoKey = photoKey;
              photosUpdated++;
            }
          }
        }

        if (target) {
          if (target.status === 'pensiun') reactivated++;
          target.name = item.name.trim();
          target.category = item.category;
          target.subject = subjectText || target.subject;
          target.photoUrl = nextPhotoUrl;
          target.simakPhotoKey = nextPhotoKey;
          target.status = 'aktif';
          target.retiredAt = null;
          target.source = 'simak';
          target.simakUserId = extId;
          target.lastSyncedAt = nowIso;
          target.updatedAt = nowIso;
          updated++;
        } else {
          const nextId = store.nextIds.staff ?? Math.max(1, ...list.map((s) => s.id + 1));
          store.nextIds.staff = nextId + 1;
          list.push({
            id: nextId,
            name: item.name.trim(),
            category: item.category,
            subject: subjectText,
            photoUrl: nextPhotoUrl,
            status: 'aktif',
            source: 'simak',
            simakUserId: extId,
            simakPhotoKey: nextPhotoKey,
            sortOrder: list.length + 1,
            retiredAt: null,
            lastSyncedAt: nowIso,
            createdAt: nowIso,
            updatedAt: nowIso,
          });
          created++;
        }
      }

      // Guru/pegawai dari SIMAK yang sudah tidak ada di SIMAK -> pindahkan ke daftar pensiun
      for (const s of list) {
        if (s.source === 'simak' && s.simakUserId && !seenSimakIds.has(s.simakUserId)) {
          if (s.status !== 'pensiun') {
            s.status = 'pensiun';
            s.retiredAt = nowIso;
            s.updatedAt = nowIso;
            retired++;
          }
        }
      }

      store.staffProfiles = list;
      writeLocalStore(store);

      return NextResponse.json({
        created,
        updated,
        retired,
        reactivated,
        photosUpdated,
        totalSimak: simakList.length,
        syncedAt: body.synced_at || nowIso,
      });
    }

    // Production MySQL mode
    const existingAll = await prisma.staffProfile.findMany();
    const bySimakId = new Map<string, (typeof existingAll)[number]>();
    for (const row of existingAll) {
      if (row.simakUserId) bySimakId.set(row.simakUserId, row);
    }
    const unlinkedPool = existingAll.filter((r) => !r.simakUserId);

    for (const item of simakList) {
      const extId = item.external_id.trim();
      seenSimakIds.add(extId);
      const photoKey = String(item.photo_key || '').trim();
      const photoUrlFromSimak = String(item.photo_url || '').trim();
      const subjectText = String(item.subject || item.position || '').trim();

      let existing = bySimakId.get(extId) || null;
      if (!existing) {
        const matched = findBestUnlinkedMatch(unlinkedPool, item.name, item.category);
        if (matched) {
          existing = matched;
          const idx = unlinkedPool.findIndex((u) => u.id === matched.id);
          if (idx >= 0) unlinkedPool.splice(idx, 1);
        }
      }

      let nextPhotoUrl = existing?.photoUrl || '';
      let nextPhotoKey = existing?.simakPhotoKey || '';

      if (photoKey && photoUrlFromSimak) {
        if (!existing || existing.simakPhotoKey !== photoKey || !existing.photoUrl) {
          const saved = await downloadAndSaveStaffPhoto(photoUrlFromSimak, extId, photoKey);
          if (saved) {
            nextPhotoUrl = saved;
            nextPhotoKey = photoKey;
            photosUpdated++;
          }
        }
      }

      if (existing) {
        if (existing.status === 'pensiun') reactivated++;
        await prisma.staffProfile.update({
          where: { id: existing.id },
          data: {
            name: item.name.trim(),
            category: item.category,
            subject: subjectText || existing.subject,
            photoUrl: nextPhotoUrl,
            simakPhotoKey: nextPhotoKey,
            status: 'aktif',
            retiredAt: null,
            source: 'simak',
            simakUserId: extId,
            lastSyncedAt: syncedAt,
          },
        });
        updated++;
      } else {
        await prisma.staffProfile.create({
          data: {
            name: item.name.trim(),
            category: item.category,
            subject: subjectText,
            photoUrl: nextPhotoUrl,
            simakPhotoKey: nextPhotoKey,
            status: 'aktif',
            source: 'simak',
            simakUserId: extId,
            lastSyncedAt: syncedAt,
            sortOrder: 100,
          },
        });
        created++;
      }
    }

    // Pindahkan guru/pegawai asal SIMAK yang sudah tidak ada di SIMAK ke status 'pensiun'
    for (const row of existingAll) {
      if (row.source === 'simak' && row.simakUserId && !seenSimakIds.has(row.simakUserId)) {
        if (row.status !== 'pensiun') {
          await prisma.staffProfile.update({
            where: { id: row.id },
            data: {
              status: 'pensiun',
              retiredAt: syncedAt,
            },
          });
          retired++;
        }
      }
    }

    return NextResponse.json({
      created,
      updated,
      retired,
      reactivated,
      photosUpdated,
      totalSimak: simakList.length,
      syncedAt: body.synced_at || syncedAt.toISOString(),
    });
  } catch (err) {
    console.error('POST /api/sync/simak-staff error:', err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Gagal menarik data guru & pegawai dari SIMAK.' },
      { status: 500 }
    );
  }
}
