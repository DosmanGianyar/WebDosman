import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { prisma } from '@/lib/prisma';
import { canManageGlobalAdmin, hashPassword, requireAdmin } from '@/lib/auth';
import { isLocalFallbackMode, readLocalStore, writeLocalStore } from '@/lib/localStore';
import { buildSimakApiUrl, formatUnits } from '@/lib/simak';

interface SimakManager {
  external_id: string;
  name: string;
  nisn?: string | null;
  nis?: string | null;
  nip?: string | null;
  email?: string | null;
  role: 'ketua' | 'pengelola_konten' | 'pembina' | 'admin_artikel';
  can_manage_content: boolean;
  is_active: boolean;
}

interface SimakExtra {
  external_id: string;
  name: string;
  unit_type?: string;
  is_active: boolean;
  pembinas: SimakManager[];
  student_managers: SimakManager[];
}

interface SimakPayload {
  extracurriculars: SimakExtra[];
  article_admins?: SimakManager[];
  synced_at?: string;
}

interface AggregatedManager {
  external_id: string;
  name: string;
  nisn?: string | null;
  nis?: string | null;
  nip?: string | null;
  email?: string | null;
  role: SimakManager['role'];
  units: string[];
}

const MAX_SIMAK_ATTEMPTS = 3;
const SIMAK_TIMEOUT_MS = 10_000;
const ROLE_PRIORITY: Record<SimakManager['role'], number> = {
  pengelola_konten: 1,
  ketua: 2,
  pembina: 3,
  admin_artikel: 4,
};

class SimakUnavailableError extends Error {}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isSimakManager(value: unknown): value is SimakManager {
  if (!isRecord(value)) return false;
  const validRoles: SimakManager['role'][] = ['ketua', 'pengelola_konten', 'pembina', 'admin_artikel'];
  const optionalIdentifiers = ['nisn', 'nis', 'nip', 'email'];
  return (
    typeof value.external_id === 'string' &&
    value.external_id.trim().length > 0 &&
    typeof value.name === 'string' &&
    typeof value.role === 'string' &&
    validRoles.some((role) => role === value.role) &&
    typeof value.can_manage_content === 'boolean' &&
    typeof value.is_active === 'boolean' &&
    optionalIdentifiers.every(
      (key) => value[key] === undefined || value[key] === null || typeof value[key] === 'string'
    )
  );
}

function isSimakPayload(value: unknown): value is SimakPayload {
  if (!isRecord(value) || !Array.isArray(value.extracurriculars)) return false;
  if (value.synced_at !== undefined && typeof value.synced_at !== 'string') return false;

  if (value.article_admins !== undefined) {
    if (!Array.isArray(value.article_admins) || !value.article_admins.every(isSimakManager)) {
      return false;
    }
  }

  return value.extracurriculars.every((extra) => {
    if (
      !isRecord(extra) ||
      typeof extra.external_id !== 'string' ||
      extra.external_id.trim().length === 0 ||
      typeof extra.name !== 'string' ||
      typeof extra.is_active !== 'boolean' ||
      !Array.isArray(extra.pembinas) ||
      !Array.isArray(extra.student_managers)
    ) {
      return false;
    }
    return extra.pembinas.every(isSimakManager) && extra.student_managers.every(isSimakManager);
  });
}

function hasValidSyncSecret(req: Request): boolean {
  const configured = String(process.env.WEB_DOSMAN_SYNC_SECRET || process.env.SIMAK_API_KEY || '').trim();
  const provided = String(req.headers.get('x-sync-secret') || '').trim();
  if (!configured || !provided) return false;

  const a = Buffer.from(configured);
  const b = Buffer.from(provided);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

async function fetchManagers(baseUrl: string, apiKey: string): Promise<Response> {
  let lastError: unknown;
  const url = buildSimakApiUrl('/v1/integration/web-dosman/extracurricular-managers', baseUrl);

  for (let attempt = 0; attempt < MAX_SIMAK_ATTEMPTS; attempt++) {
    try {
      const response = await fetch(url, {
        headers: { 'X-Integration-Key': apiKey },
        cache: 'no-store',
        signal: AbortSignal.timeout(SIMAK_TIMEOUT_MS),
      });
      if (
        (response.status === 429 || response.status >= 500) &&
        attempt < MAX_SIMAK_ATTEMPTS - 1
      ) {
        const retryAfterHeader = response.headers.get('retry-after');
        const retryAfterSeconds = retryAfterHeader ? Number(retryAfterHeader) : Number.NaN;
        const delay = Number.isFinite(retryAfterSeconds)
          ? Math.min(Math.max(retryAfterSeconds * 1000, 0), 2000)
          : 250 * 2 ** attempt;
        await new Promise((resolve) => setTimeout(resolve, delay));
        continue;
      }
      return response;
    } catch (error) {
      lastError = error;
      if (attempt < MAX_SIMAK_ATTEMPTS - 1) {
        await new Promise((resolve) => setTimeout(resolve, 250 * 2 ** attempt));
      }
    }
  }

  throw new SimakUnavailableError(
    lastError instanceof Error ? lastError.message : 'SIMAK tidak merespons'
  );
}

export async function POST(req: Request) {
  const secretAuthorized = hasValidSyncSecret(req);
  if (!secretAuthorized) {
    const admin = await requireAdmin();
    if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    if (!canManageGlobalAdmin(admin.role, admin.unit, admin.externalRole)) {
      return NextResponse.json({ error: 'Hanya Super Admin yang dapat menjalankan sinkronisasi SIMAK' }, { status: 403 });
    }
  }

  let revokeExternalIds: string[] = [];
  if (secretAuthorized) {
    try {
      const rawBody = await req.json().catch(() => null);
      if (isRecord(rawBody)) {
        const collected: string[] = [];
        if (rawBody.revoke_external_id !== undefined && rawBody.revoke_external_id !== null) {
          const single = String(rawBody.revoke_external_id).trim();
          if (single) collected.push(single);
        }
        if (Array.isArray(rawBody.revoke_external_ids)) {
          for (const item of rawBody.revoke_external_ids) {
            const val = String(item ?? '').trim();
            if (val) collected.push(val);
          }
        }
        revokeExternalIds = Array.from(new Set(collected));
      }
    } catch {
      // ignore empty or non-JSON webhook body
    }
  }

  const baseUrl = String(process.env.SIMAK_API_BASE_URL || '').trim();
  const apiKey = String(process.env.SIMAK_API_KEY || '').trim();
  if (!baseUrl || !apiKey) {
    return NextResponse.json({ error: 'Konfigurasi SIMAK_API_BASE_URL atau SIMAK_API_KEY belum tersedia' }, { status: 503 });
  }

  try {
    const response = await fetchManagers(baseUrl, apiKey);
    if (!response.ok) {
      return NextResponse.json({ error: `Sinkronisasi SIMAK ditolak (${response.status})` }, { status: 502 });
    }

    let responseBody: unknown;
    try {
      responseBody = await response.json();
    } catch {
      return NextResponse.json({ error: 'Respons sinkronisasi SIMAK bukan JSON yang valid' }, { status: 502 });
    }
    if (!isSimakPayload(responseBody)) {
      return NextResponse.json({ error: 'Struktur respons sinkronisasi SIMAK tidak valid' }, { status: 502 });
    }

    const payload = responseBody;
    const extras = payload.extracurriculars.filter((x) => x.is_active);
    const managers = new Map<string, AggregatedManager>();

    for (const extra of extras) {
      for (const manager of [...(extra.student_managers || []), ...(extra.pembinas || [])]) {
        if (!manager.is_active || !manager.can_manage_content) continue;
        const existing = managers.get(manager.external_id);
        if (!existing) {
          managers.set(manager.external_id, {
            external_id: manager.external_id,
            name: manager.name,
            nisn: manager.nisn,
            nis: manager.nis,
            nip: manager.nip,
            email: manager.email,
            role: manager.role,
            units: extra.name ? [extra.name] : [],
          });
          continue;
        }

        if (ROLE_PRIORITY[manager.role] > ROLE_PRIORITY[existing.role]) {
          existing.role = manager.role;
        }
        existing.name = manager.name || existing.name;
        existing.nisn = existing.nisn || manager.nisn;
        existing.nis = existing.nis || manager.nis;
        existing.nip = existing.nip || manager.nip;
        existing.email = existing.email || manager.email;
        if (extra.name) {
          existing.units.push(extra.name);
        }
      }
    }

    // Gabungkan daftar Guru Admin Artikel Web dari SIMAK (prioritas tertinggi: admin_artikel)
    for (const articleAdmin of payload.article_admins || []) {
      if (!articleAdmin.is_active || !articleAdmin.can_manage_content) continue;
      const existing = managers.get(articleAdmin.external_id);
      if (!existing) {
        managers.set(articleAdmin.external_id, {
          external_id: articleAdmin.external_id,
          name: articleAdmin.name,
          nip: articleAdmin.nip,
          email: articleAdmin.email,
          role: 'admin_artikel',
          units: ['Admin Artikel'],
        });
      } else {
        existing.role = 'admin_artikel';
        existing.name = articleAdmin.name || existing.name;
        existing.nip = existing.nip || articleAdmin.nip;
        existing.email = existing.email || articleAdmin.email;
        if (!existing.units.includes('Admin Artikel')) {
          existing.units.unshift('Admin Artikel');
        }
      }
    }

    if (managers.size === 0) {
      return NextResponse.json(
        {
          error:
            'SIMAK mengembalikan 0 data pengelola/pembina aktif. Sinkronisasi dibatalkan demi keamanan agar akun yang sudah ada tidak otomatis dinonaktifkan.',
        },
        { status: 422 }
      );
    }

    let created = 0;
    let updated = 0;
    let deactivated = 0;

    if (isLocalFallbackMode()) {
      const store = readLocalStore();
      const syncedExternalKeys = new Set<string>();

      for (const manager of managers.values()) {
        const isTeacher = manager.role === 'pembina' || manager.role === 'admin_artikel';
        const username = isTeacher
          ? String(manager.nip || manager.email || '').trim()
          : String(manager.nisn || manager.nis || '').trim();
        const combinedUnit = formatUnits(manager.units) || (manager.role === 'admin_artikel' ? 'Admin Artikel' : '');
        if (!username || !combinedUnit) continue;

        const externalKey = `simak:${manager.external_id}`;
        syncedExternalKeys.add(externalKey);

        let target = store.users.find((u) => u.externalSource === 'simak' && u.externalId === manager.external_id);
        let wasCreated = false;

        if (!target) {
          const existingUsername = store.users.find((u) => u.username === username);
          if (existingUsername) {
            target = existingUsername;
          } else {
            const id = store.nextIds.user++;
            target = {
              id,
              username,
              name: manager.name,
              passwordHash: await hashPassword(crypto.randomBytes(24).toString('hex')),
              role: isTeacher ? 'admin_guru' : 'kontributor_siswa',
              unit: combinedUnit,
              isActive: true,
              createdAt: new Date().toISOString(),
              externalSource: 'simak',
              externalId: manager.external_id,
              externalRole: manager.role,
              lastSyncedAt: new Date().toISOString(),
            };
            store.users.unshift(target);
            created++;
            wasCreated = true;
          }
        }

        if (target && !wasCreated) {
          target.name = manager.name;
          target.username = username;
          target.unit = combinedUnit;
          target.isActive = true;
          target.role = isTeacher ? 'admin_guru' : 'kontributor_siswa';
          target.externalSource = 'simak';
          target.externalId = manager.external_id;
          target.externalRole = manager.role;
          target.lastSyncedAt = new Date().toISOString();
          if (!target.createdAt) target.createdAt = new Date().toISOString();
          updated++;
        }
      }

      const nowIso = new Date().toISOString();
      const revokeSet = new Set(revokeExternalIds);
      for (const user of store.users) {
        if (user.externalSource === 'simak' && user.externalId) {
          const shouldDeactivate = !syncedExternalKeys.has(`simak:${user.externalId}`);
          const shouldRevokeSessions = shouldDeactivate || revokeSet.has(user.externalId);
          if (shouldDeactivate && user.isActive) {
            user.isActive = false;
            deactivated++;
          }
          if (shouldRevokeSessions) {
            for (const s of store.sessions) {
              if (s.userId === user.id && !s.revokedAt) {
                s.revokedAt = nowIso;
              }
            }
          }
        }
      }
      writeLocalStore(store);
      return NextResponse.json({ created, updated, deactivated, revoked: revokeExternalIds.length, extras: extras.length, syncedAt: payload.synced_at || new Date().toISOString() });
    }

    await prisma.$transaction(
      async (tx) => {
        const syncedExternalKeys = new Set<string>();
        for (const manager of managers.values()) {
          const isTeacher = manager.role === 'pembina' || manager.role === 'admin_artikel';
          const username = isTeacher
            ? String(manager.nip || manager.email || '').trim()
            : String(manager.nisn || manager.nis || '').trim();
          const combinedUnit = formatUnits(manager.units) || (manager.role === 'admin_artikel' ? 'Admin Artikel' : '');
          if (!username || !combinedUnit) continue;

          syncedExternalKeys.add(manager.external_id);
          const existing = await tx.adminUser.findFirst({
            where: { externalSource: 'simak', externalId: manager.external_id },
          });
          const accountData = {
            username,
            name: manager.name,
            unit: combinedUnit,
            role: isTeacher ? 'admin_guru' : 'kontributor_siswa',
            isActive: true,
            externalSource: 'simak',
            externalId: manager.external_id,
            externalRole: manager.role,
            lastSyncedAt: new Date(),
          };

          if (existing) {
            await tx.adminUser.update({
              where: { id: existing.id },
              data: accountData,
            });
            updated++;
            continue;
          }

          const usernameOwner = await tx.adminUser.findUnique({ where: { username } });
          if (usernameOwner) {
            await tx.adminUser.update({
              where: { id: usernameOwner.id },
              data: accountData,
            });
            updated++;
          } else {
            await tx.adminUser.create({
              data: {
                ...accountData,
                passwordHash: await hashPassword(crypto.randomBytes(24).toString('hex')),
              },
            });
            created++;
          }
        }

        const syncedUsers = await tx.adminUser.findMany({
          where: { externalSource: 'simak', isActive: true },
          select: { id: true, externalId: true },
        });
        const revokeSet = new Set(revokeExternalIds);
        for (const user of syncedUsers) {
          if (user.externalId && !syncedExternalKeys.has(user.externalId)) {
            await tx.adminUser.update({
              where: { id: user.id },
              data: { isActive: false },
            });
            await tx.userSession.updateMany({
              where: { userId: user.id, revokedAt: null },
              data: { revokedAt: new Date() },
            });
            deactivated++;
          } else if (user.externalId && revokeSet.has(user.externalId)) {
            await tx.userSession.updateMany({
              where: { userId: user.id, revokedAt: null },
              data: { revokedAt: new Date() },
            });
          }
        }
      },
      { maxWait: 10_000, timeout: 30_000 }
    );

    try {
      await prisma.syncLog.create({
        data: {
          source: 'simak',
          status: 'success',
          created,
          updated,
          deactivated,
          extras: extras.length,
          syncedAt: payload.synced_at ? new Date(payload.synced_at) : new Date(),
        },
      });
    } catch (logError) {
      console.warn('Gagal menyimpan riwayat sinkronisasi:', logError);
    }

    return NextResponse.json({ created, updated, deactivated, extras: extras.length, syncedAt: payload.synced_at || new Date().toISOString() });
  } catch (error) {
    console.error('Sync SIMAK error:', error);
    if (!isLocalFallbackMode()) {
      try {
        await prisma.syncLog.create({
          data: {
            source: 'simak',
            status: 'failed',
            error: error instanceof Error ? error.message : 'Gagal sinkronisasi SIMAK',
          },
        });
      } catch {}
    }

    const simakUnavailable = error instanceof SimakUnavailableError;
    return NextResponse.json(
      {
        error: simakUnavailable
          ? 'SIMAK tidak merespons setelah beberapa percobaan. Silakan coba sinkronisasi kembali.'
          : 'Gagal menyimpan hasil sinkronisasi SIMAK.',
      },
      { status: simakUnavailable ? 503 : 500 }
    );
  }
}

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (admin.role !== 'superadmin') return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  if (isLocalFallbackMode()) {
    return NextResponse.json({ logs: [] });
  }

  try {
    const logs = await prisma.syncLog.findMany({
      orderBy: { createdAt: 'desc' },
      take: 20,
    });
    return NextResponse.json({
      logs: logs.map((log) => ({
        ...log,
        syncedAt: log.syncedAt.toISOString(),
        createdAt: log.createdAt.toISOString(),
      })),
    });
  } catch {
    return NextResponse.json({ logs: [] });
  }
}
