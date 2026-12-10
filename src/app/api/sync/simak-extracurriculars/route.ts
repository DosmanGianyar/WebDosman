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
  synced_at?: string;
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

        if (logoKey && logoUrlFromSimak) {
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
          target.description = String(item.description || '').trim() || target.description;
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

      if (logoKey && logoUrlFromSimak) {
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
        await prisma.extracurricularItem.update({
          where: { id: existing.id },
          data: {
            name: item.name.trim(),
            description: String(item.description || '').trim() || existing.description,
            pembinaNames: String(item.pembina_names || '').trim(),
            ketuaName: String(item.ketua_name || '').trim(),
            logoUrl: nextLogoUrl,
            simakLogoKey: nextLogoKey,
            simakId: extId,
            isActive: item.is_active !== false,
            lastSyncedAt: syncedAt,
          },
        });
        updated++;
      } else {
        await prisma.extracurricularItem.create({
          data: {
            name: item.name.trim(),
            description: String(item.description || '').trim(),
            pembinaNames: String(item.pembina_names || '').trim(),
            ketuaName: String(item.ketua_name || '').trim(),
            logoUrl: nextLogoUrl,
            simakLogoKey: nextLogoKey,
            simakId: extId,
            isActive: item.is_active !== false,
            lastSyncedAt: syncedAt,
            sortOrder: 0,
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
