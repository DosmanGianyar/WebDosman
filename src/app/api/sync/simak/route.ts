import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { prisma } from '@/lib/prisma';
import { canApproveContent, hashPassword, requireAdmin } from '@/lib/auth';
import { isLocalFallbackMode, readLocalStore, writeLocalStore } from '@/lib/localStore';

interface SimakManager {
  external_id: string;
  name: string;
  nisn?: string | null;
  nis?: string | null;
  nip?: string | null;
  email?: string | null;
  role: 'ketua' | 'pengelola_konten' | 'pembina';
  can_manage_content: boolean;
  is_active: boolean;
}

interface SimakExtra {
  external_id: string;
  name: string;
  is_active: boolean;
  pembinas: SimakManager[];
  student_managers: SimakManager[];
}

export async function POST() {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!canApproveContent(admin.role)) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const baseUrl = String(process.env.SIMAK_API_BASE_URL || '').replace(/\/+$/, '');
  const apiKey = String(process.env.SIMAK_API_KEY || '');
  if (!baseUrl || !apiKey) {
    return NextResponse.json({ error: 'Konfigurasi SIMAK_API_BASE_URL atau SIMAK_API_KEY belum tersedia' }, { status: 503 });
  }

  try {
    const response = await fetch(`${baseUrl}/v1/integration/web-dosman/extracurricular-managers`, {
      headers: { 'X-Integration-Key': apiKey },
      cache: 'no-store',
    });
    if (!response.ok) {
      return NextResponse.json({ error: `Sinkronisasi SIMAK ditolak (${response.status})` }, { status: 502 });
    }

    const payload = await response.json() as { extracurriculars?: SimakExtra[]; synced_at?: string };
    const extras = Array.from(payload.extracurriculars || []).filter((x) => x.is_active);
    const managers = new Map<string, SimakManager & { unit: string }>();

    for (const extra of extras) {
      for (const manager of [...(extra.student_managers || []), ...(extra.pembinas || [])]) {
        if (!manager.is_active || !manager.can_manage_content) continue;
        const key = `${manager.role}:${manager.external_id}`;
        managers.set(key, { ...manager, unit: extra.name });
      }
    }

    let created = 0;
    let updated = 0;
    let deactivated = 0;

    if (isLocalFallbackMode()) {
      const store = readLocalStore();
      const syncedExternalKeys = new Set<string>();

      for (const manager of managers.values()) {
        const isPembina = manager.role === 'pembina';
        const username = isPembina
          ? String(manager.nip || manager.email || '').trim()
          : String(manager.nisn || manager.nis || '').trim();
        if (!username) continue;

        const externalKey = `simak:${manager.external_id}`;
        syncedExternalKeys.add(externalKey);
        let target = store.users.find((u) => u.externalSource === 'simak' && u.externalId === manager.external_id);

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
              role: isPembina ? 'admin_guru' : 'kontributor_siswa',
              unit: manager.unit,
              isActive: true,
              createdAt: new Date().toISOString(),
              externalSource: 'simak',
              externalId: manager.external_id,
              externalRole: manager.role,
              lastSyncedAt: new Date().toISOString(),
            };
            store.users.unshift(target);
            created++;
          }
        }

        if (target) {
          target.name = manager.name;
          target.username = username;
          target.unit = manager.unit;
          target.isActive = true;
          target.role = isPembina ? 'admin_guru' : 'kontributor_siswa';
          target.externalSource = 'simak';
          target.externalId = manager.external_id;
          target.externalRole = manager.role;
          target.lastSyncedAt = new Date().toISOString();
          if (!target.createdAt) target.createdAt = new Date().toISOString();
          if (target.id !== store.nextIds.user - 1 || created === 0) updated++;
        }
      }

      for (const user of store.users) {
        if (user.externalSource === 'simak' && user.externalId && !syncedExternalKeys.has(`simak:${user.externalId}`)) {
          if (user.isActive) {
            user.isActive = false;
            deactivated++;
          }
        }
      }
      writeLocalStore(store);
      return NextResponse.json({ created, updated, deactivated, extras: extras.length, syncedAt: payload.synced_at || new Date().toISOString() });
    }

    const syncedExternalKeys = new Set<string>();
    for (const manager of managers.values()) {
      const isPembina = manager.role === 'pembina';
      const username = isPembina
        ? String(manager.nip || manager.email || '').trim()
        : String(manager.nisn || manager.nis || '').trim();
      if (!username) continue;

      syncedExternalKeys.add(manager.external_id);
      const existing = await prisma.adminUser.findFirst({
        where: { externalSource: 'simak', externalId: manager.external_id },
      });

      if (existing) {
        await prisma.adminUser.update({
          where: { id: existing.id },
          data: {
            username,
            name: manager.name,
            unit: manager.unit,
            role: isPembina ? 'admin_guru' : 'kontributor_siswa',
            isActive: true,
            externalSource: 'simak',
            externalId: manager.external_id,
            externalRole: manager.role,
            lastSyncedAt: new Date(),
          },
        });
        updated++;
      } else {
        const usernameOwner = await prisma.adminUser.findUnique({ where: { username } });
        if (usernameOwner) {
          await prisma.adminUser.update({
            where: { id: usernameOwner.id },
            data: {
              name: manager.name,
              unit: manager.unit,
              role: isPembina ? 'admin_guru' : 'kontributor_siswa',
              isActive: true,
              externalSource: 'simak',
              externalId: manager.external_id,
              externalRole: manager.role,
              lastSyncedAt: new Date(),
            },
          });
          updated++;
        } else {
          await prisma.adminUser.create({
            data: {
              username,
              name: manager.name,
              passwordHash: await hashPassword(crypto.randomBytes(24).toString('hex')),
              role: isPembina ? 'admin_guru' : 'kontributor_siswa',
              unit: manager.unit,
              isActive: true,
              externalSource: 'simak',
              externalId: manager.external_id,
              externalRole: manager.role,
              lastSyncedAt: new Date(),
            },
          });
          created++;
        }
      }
    }

    const syncedUsers = await prisma.adminUser.findMany({
      where: { externalSource: 'simak', isActive: true },
      select: { id: true, externalId: true },
    });
    for (const user of syncedUsers) {
      if (user.externalId && !syncedExternalKeys.has(user.externalId)) {
        await prisma.adminUser.update({ where: { id: user.id }, data: { isActive: false } });
        deactivated++;
      }
    }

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

    return NextResponse.json({ error: 'Gagal sinkronisasi database SIMAK' }, { status: 500 });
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
