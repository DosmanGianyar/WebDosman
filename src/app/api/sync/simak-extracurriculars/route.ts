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
import { parseExtraOrg } from '@/lib/studentOrg';
import {
  normalizeStudentPhotoNameKey,
  resolveStudentPhotoWithManualPriority,
  type SimakStudentPhotoRef,
} from '@/lib/simakStudentPhotos';

interface SimakExtraItem {
  external_id: string;
  name: string;
  description?: string | null;
  pembina_names?: string | null;
  ketua_name?: string | null;
  logo_key?: string | null;
  logo_url?: string | null;
  is_active?: boolean;
}

interface SimakExtraPayload {
  extracurriculars: SimakExtraItem[];
  student_photos?: SimakStudentPhotoRef[];
  synced_at?: string;
}

/** Mengembalikan true jika logo diisi manual lewat Web (bukan `/uploads/ekstra/simak-ekstra-...`). */
function isManualWebExtraLogo(url?: string | null): boolean {
  const clean = String(url || '').trim();
  return clean.length > 0 && !clean.startsWith('/uploads/ekstra/simak-ekstra-');
}

async function syncExtraStructurePhotos(params: {
  extra: {
    id?: number;
    name: string;
    description?: string | null;
    pembinaNames?: string | null;
    ketuaName?: string | null;
    logoUrl?: string | null;
    structureJson?: string | null;
  };
  studentPhotoMap: Map<string, SimakStudentPhotoRef>;
  memoryCache: Map<string, string | null>;
}): Promise<{ structureJson: string | undefined; updatedCount: number }> {
  const { extra, studentPhotoMap, memoryCache } = params;
  if (studentPhotoMap.size === 0) {
    return { structureJson: undefined, updatedCount: 0 };
  }

  const hasExistingStructure = Boolean(String(extra.structureJson || '').trim());
  const ketuaKey = normalizeStudentPhotoNameKey(extra.ketuaName);
  if (!hasExistingStructure && (!ketuaKey || !studentPhotoMap.has(ketuaKey))) {
    return { structureJson: undefined, updatedCount: 0 };
  }

  const parsed = parseExtraOrg({
    id: extra.id ?? 0,
    name: extra.name,
    description: extra.description || '',
    pembinaNames: extra.pembinaNames || '',
    ketuaName: extra.ketuaName || '',
    logoUrl: extra.logoUrl || '',
    structureJson: extra.structureJson || '',
  });

  let updatedCount = 0;

  for (const exec of parsed.executives) {
    const key = normalizeStudentPhotoNameKey(exec.name);
    const ref = key ? studentPhotoMap.get(key) || null : null;
    if (!ref) continue;
    const nextPhoto = await resolveStudentPhotoWithManualPriority({
      existingPhotoUrl: exec.photoUrl,
      simakPhoto: ref,
      memoryCache,
    });
    if (nextPhoto !== (exec.photoUrl || '')) {
      exec.photoUrl = nextPhoto;
      updatedCount++;
    }
  }

  for (const div of parsed.divisions) {
    const coordKey = normalizeStudentPhotoNameKey(div.coordinatorName);
    const coordRef = coordKey ? studentPhotoMap.get(coordKey) || null : null;
    if (coordRef) {
      const nextCoordPhoto = await resolveStudentPhotoWithManualPriority({
        existingPhotoUrl: div.coordinatorPhoto,
        simakPhoto: coordRef,
        memoryCache,
      });
      if (nextCoordPhoto !== (div.coordinatorPhoto || '')) {
        div.coordinatorPhoto = nextCoordPhoto;
        updatedCount++;
      }
    }

    for (const m of div.members || []) {
      const mKey = normalizeStudentPhotoNameKey(m.name);
      const mRef = mKey ? studentPhotoMap.get(mKey) || null : null;
      if (!mRef) continue;
      const nextMemberPhoto = await resolveStudentPhotoWithManualPriority({
        existingPhotoUrl: m.photoUrl,
        simakPhoto: mRef,
        memoryCache,
      });
      if (nextMemberPhoto !== (m.photoUrl || '')) {
        m.photoUrl = nextMemberPhoto;
        updatedCount++;
      }
    }
  }

  for (const rm of parsed.rosterMembers || []) {
    const rKey = normalizeStudentPhotoNameKey(rm.name);
    const rRef = rKey ? studentPhotoMap.get(rKey) || null : null;
    if (!rRef) continue;
    const nextRosterPhoto = await resolveStudentPhotoWithManualPriority({
      existingPhotoUrl: rm.photoUrl,
      simakPhoto: rRef,
      memoryCache,
    });
    if (nextRosterPhoto !== (rm.photoUrl || '')) {
      rm.photoUrl = nextRosterPhoto;
      updatedCount++;
    }
  }

  if (updatedCount === 0) {
    return { structureJson: undefined, updatedCount: 0 };
  }

  return { structureJson: JSON.stringify(parsed), updatedCount };
}

const MAX_ATTEMPTS = 3;
const TIMEOUT_MS = 15_000;

function isValidPayload(value: unknown): value is SimakExtraPayload {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const obj = value as Record<string, unknown>;
  if (!Array.isArray(obj.extracurriculars)) return false;
  return obj.extracurriculars.every((item) => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) return false;
    const row = item as Record<string, unknown>;
    return (
      typeof row.external_id === 'string' &&
      row.external_id.trim().length > 0 &&
      typeof row.name === 'string' &&
      row.name.trim().length > 0
    );
  });
}

async function fetchSimakExtras(baseUrl: string, apiKey: string): Promise<Response> {
  const url = buildSimakApiUrl('/v1/integration/web-dosman/extracurriculars', baseUrl);
  let lastError: unknown;

  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    try {
      const res = await fetch(url, {
        headers: { 'X-Integration-Key': apiKey },
        cache: 'no-store',
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      if ((res.status === 429 || res.status >= 500) && attempt < MAX_ATTEMPTS - 1) {
        await new Promise((r) => setTimeout(r, 300 * 2 ** attempt));
        continue;
      }
      return res;
    } catch (err) {
      lastError = err;
      if (attempt < MAX_ATTEMPTS - 1) {
        await new Promise((r) => setTimeout(r, 300 * 2 ** attempt));
      }
    }
  }

  throw new Error(lastError instanceof Error ? lastError.message : 'SIMAK tidak merespons');
}

async function downloadAndSaveExtraLogo(
  logoUrl: string,
  externalId: string,
  logoKey: string
): Promise<string | null> {
  try {
    const res = await fetch(logoUrl, {
      cache: 'no-store',
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) return null;

    const contentType = res.headers.get('content-type') || '';
    if (!contentType.startsWith('image/')) return null;

    const arrayBuf = await res.arrayBuffer();
    if (arrayBuf.byteLength === 0 || arrayBuf.byteLength > 8 * 1024 * 1024) return null;

    const uploadRoot = process.env.UPLOAD_DIR || path.join(process.cwd(), 'public', 'uploads');
    const targetDir = path.join(uploadRoot, 'ekstra');
    await fs.mkdir(targetDir, { recursive: true });

    const outBuffer = await sharp(Buffer.from(arrayBuf))
      .rotate()
      .resize({ width: 512, height: 512, fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 88 })
      .toBuffer();

    const shortHash = crypto.createHash('sha1').update(logoKey).digest('hex').slice(0, 8);
    const safeId = externalId.replace(/[^a-zA-Z0-9_-]/g, '');
    const fileName = `simak-ekstra-${safeId}-${shortHash}.webp`;
    await fs.writeFile(path.join(targetDir, fileName), outBuffer);

    return `/uploads/ekstra/${fileName}`;
  } catch (err) {
    console.warn(`Gagal mengunduh logo ekstra SIMAK ID ${externalId}:`, err);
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
      { error: 'Konfigurasi SIMAK_API_BASE_URL atau SIMAK_API_KEY belum tersedia.' },
      { status: 503 }
    );
  }

  try {
    const response = await fetchSimakExtras(baseUrl, apiKey);
    if (!response.ok) {
      return NextResponse.json(
        { error: `Permintaan data ekstrakurikuler ke SIMAK ditolak (HTTP ${response.status}).` },
        { status: 502 }
      );
    }

    let body: unknown;
    try {
      body = await response.json();
    } catch {
      return NextResponse.json({ error: 'Respons SIMAK bukan JSON yang valid' }, { status: 502 });
    }

    if (!isValidPayload(body)) {
      return NextResponse.json(
        { error: 'Struktur respons data ekstrakurikuler SIMAK tidak valid' },
        { status: 502 }
      );
    }

    const list = body.extracurriculars;
    if (list.length === 0) {
      return NextResponse.json(
        { error: 'SIMAK mengembalikan 0 ekstrakurikuler. Sinkronisasi dibatalkan demi keamanan.' },
        { status: 422 }
      );
    }

    const syncedAt = new Date();
    const seenIds = new Set<string>();
    let created = 0;
    let updated = 0;
    let deactivated = 0;
    let logosUpdated = 0;
    let studentPhotosUpdated = 0;

    const studentPhotoMap = new Map<string, SimakStudentPhotoRef>();
    if (Array.isArray(body.student_photos)) {
      for (const sp of body.student_photos) {
        const key = normalizeStudentPhotoNameKey(sp?.name);
        if (key && sp?.external_id && sp?.photo_url) {
          studentPhotoMap.set(key, sp);
        }
      }
    }
    const studentPhotoCache = new Map<string, string | null>();

    if (isLocalFallbackMode()) {
      const store = readLocalStore();
      const rows = [...(store.extracurriculars || [])];
      const nowIso = syncedAt.toISOString();

      for (const item of list) {
        const extId = item.external_id.trim();
        seenIds.add(extId);
        const logoKey = String(item.logo_key || '').trim();
        const logoUrlFromSimak = String(item.logo_url || '').trim();

        const target =
          rows.find((r) => r.simakId === extId) ||
          rows.find((r) => !r.simakId && r.name.toLowerCase() === item.name.trim().toLowerCase()) ||
          null;

        let nextLogoUrl = target?.logoUrl || '';
        let nextLogoKey = target?.simakLogoKey || '';

        if (!isManualWebExtraLogo(target?.logoUrl) && logoKey && logoUrlFromSimak) {
          if (!target || target.simakLogoKey !== logoKey || !target.logoUrl) {
            const saved = await downloadAndSaveExtraLogo(logoUrlFromSimak, extId, logoKey);
            if (saved) {
              nextLogoUrl = saved;
              nextLogoKey = logoKey;
              logosUpdated++;
            }
          }
        }

        if (target) {
          target.name = item.name.trim();
          target.description = target.description?.trim() || String(item.description || '').trim();
          target.pembinaNames = String(item.pembina_names || '').trim();
          target.ketuaName = String(item.ketua_name || '').trim();
          target.logoUrl = nextLogoUrl;
          target.simakLogoKey = nextLogoKey;
          target.simakId = extId;
          target.isActive = item.is_active !== false;
          target.lastSyncedAt = nowIso;
          target.updatedAt = nowIso;
          updated++;
        } else {
          const nextId =
            store.nextIds.extracurricular ?? Math.max(1, ...rows.map((r) => r.id + 1));
          store.nextIds.extracurricular = nextId + 1;
          rows.push({
            id: nextId,
            name: item.name.trim(),
            description: String(item.description || '').trim(),
            pembinaNames: String(item.pembina_names || '').trim(),
            ketuaName: String(item.ketua_name || '').trim(),
            logoUrl: nextLogoUrl,
            simakId: extId,
            simakLogoKey: nextLogoKey,
            isActive: item.is_active !== false,
            sortOrder: rows.length + 1,
            lastSyncedAt: nowIso,
            createdAt: nowIso,
            updatedAt: nowIso,
          });
          created++;
        }
      }

      for (const r of rows) {
        if (r.simakId && !seenIds.has(r.simakId) && r.isActive) {
          r.isActive = false;
          r.updatedAt = nowIso;
          deactivated++;
        }
      }

      store.extracurriculars = rows;
      writeLocalStore(store);

      return NextResponse.json({
        created,
        updated,
        deactivated,
        logosUpdated,
        totalSimak: list.length,
        syncedAt: body.synced_at || nowIso,
      });
    }

    const existingAll = await prisma.extracurricularItem.findMany();
    const bySimakId = new Map<string, (typeof existingAll)[number]>();
    for (const row of existingAll) {
      if (row.simakId) bySimakId.set(row.simakId, row);
    }

    for (const item of list) {
      const extId = item.external_id.trim();
      seenIds.add(extId);
      const logoKey = String(item.logo_key || '').trim();
      const logoUrlFromSimak = String(item.logo_url || '').trim();

      const existing =
        bySimakId.get(extId) ||
        existingAll.find(
          (r) => !r.simakId && r.name.toLowerCase() === item.name.trim().toLowerCase()
        ) ||
        null;

      let nextLogoUrl = existing?.logoUrl || '';
      let nextLogoKey = existing?.simakLogoKey || '';

      if (!isManualWebExtraLogo(existing?.logoUrl) && logoKey && logoUrlFromSimak) {
        if (!existing || existing.simakLogoKey !== logoKey || !existing.logoUrl) {
          const saved = await downloadAndSaveExtraLogo(logoUrlFromSimak, extId, logoKey);
          if (saved) {
            nextLogoUrl = saved;
            nextLogoKey = logoKey;
            logosUpdated++;
          }
        }
      }

      if (existing) {
        const nextName = item.name.trim();
        const nextDesc = existing.description?.trim() || String(item.description || '').trim();
        const nextPembina = String(item.pembina_names || '').trim();
        const nextKetua = String(item.ketua_name || '').trim();
        const photoSync = await syncExtraStructurePhotos({
          extra: {
            id: existing.id,
            name: nextName,
            description: nextDesc,
            pembinaNames: nextPembina,
            ketuaName: nextKetua,
            logoUrl: nextLogoUrl,
            structureJson: existing.structureJson,
          },
          studentPhotoMap,
          memoryCache: studentPhotoCache,
        });
        studentPhotosUpdated += photoSync.updatedCount;

        await prisma.extracurricularItem.update({
          where: { id: existing.id },
          data: {
            name: nextName,
            description: nextDesc,
            pembinaNames: nextPembina,
            ketuaName: nextKetua,
            logoUrl: nextLogoUrl,
            simakLogoKey: nextLogoKey,
            simakId: extId,
            isActive: item.is_active !== false,
            lastSyncedAt: syncedAt,
            ...(photoSync.structureJson ? { structureJson: photoSync.structureJson } : {}),
          },
        });
        updated++;
      } else {
        const nextName = item.name.trim();
        const nextDesc = String(item.description || '').trim();
        const nextPembina = String(item.pembina_names || '').trim();
        const nextKetua = String(item.ketua_name || '').trim();
        const photoSync = await syncExtraStructurePhotos({
          extra: {
            id: 0,
            name: nextName,
            description: nextDesc,
            pembinaNames: nextPembina,
            ketuaName: nextKetua,
            logoUrl: nextLogoUrl,
            structureJson: '',
          },
          studentPhotoMap,
          memoryCache: studentPhotoCache,
        });
        studentPhotosUpdated += photoSync.updatedCount;

        await prisma.extracurricularItem.create({
          data: {
            name: nextName,
            description: nextDesc,
            pembinaNames: nextPembina,
            ketuaName: nextKetua,
            logoUrl: nextLogoUrl,
            simakLogoKey: nextLogoKey,
            simakId: extId,
            isActive: item.is_active !== false,
            lastSyncedAt: syncedAt,
            sortOrder: 0,
            ...(photoSync.structureJson ? { structureJson: photoSync.structureJson } : {}),
          },
        });
        created++;
      }
    }

    for (const row of existingAll) {
      if (row.simakId && !seenIds.has(row.simakId) && row.isActive) {
        await prisma.extracurricularItem.update({
          where: { id: row.id },
          data: { isActive: false },
        });
        deactivated++;
      }
    }

    return NextResponse.json({
      created,
      updated,
      deactivated,
      logosUpdated,
      studentPhotosUpdated,
      totalSimak: list.length,
      syncedAt: body.synced_at || syncedAt.toISOString(),
    });
  } catch (err) {
    console.error('POST /api/sync/simak-extracurriculars error:', err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Gagal menarik data ekstrakurikuler dari SIMAK.' },
      { status: 500 }
    );
  }
}
