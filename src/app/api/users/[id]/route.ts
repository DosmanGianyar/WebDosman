import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { isLocalFallbackMode, readLocalStore, writeLocalStore } from '@/lib/localStore';
import {
  canApproveContent,
  hashPassword,
  isScopedPembina,
  isSuperAdmin,
  normalizeRole,
  requireAdmin,
  revokeAllUserSessions,
} from '@/lib/auth';
import { matchesAnyUnit } from '@/lib/simak';

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (!canApproveContent(admin.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const { id } = await context.params;
  const numId = Number(id);
  if (!Number.isFinite(numId)) {
    return NextResponse.json({ error: 'ID tidak valid' }, { status: 400 });
  }

  try {
    const body = await req.json();
    const callerIsSuper = isSuperAdmin(admin.role);
    const scopedPembina = isScopedPembina(admin.role, admin.unit, admin.externalRole);

    if (isLocalFallbackMode()) {
      const store = readLocalStore();
      const idx = store.users.findIndex((u) => u.id === numId);
      if (idx === -1) {
        return NextResponse.json({ error: 'Akun tidak ditemukan' }, { status: 404 });
      }
      const target = store.users[idx];
      if (!callerIsSuper && normalizeRole(target.role) !== 'kontributor_siswa') {
        return NextResponse.json(
          { error: 'Hanya Super Admin yang dapat mengubah akun Guru atau Super Admin' },
          { status: 403 }
        );
      }
      if (scopedPembina && !matchesAnyUnit(admin.unit, target.unit)) {
        return NextResponse.json(
          { error: 'Anda hanya dapat mengelola akun siswa dari ekstrakurikuler/OSIS binaan Anda' },
          { status: 403 }
        );
      }
      if (body.isActive === false && target.id === admin.userId) {
        return NextResponse.json(
          { error: 'Anda tidak dapat menonaktifkan akun Anda sendiri' },
          { status: 400 }
        );
      }

      let shouldRevokeSessions = Boolean(body.revokeSessions);
      if (body.name !== undefined && String(body.name).trim()) {
        target.name = String(body.name).trim();
      }
      if (body.unit !== undefined) {
        target.unit = String(body.unit).trim();
      }
      if (typeof body.isActive === 'boolean') {
        if (body.isActive === false) shouldRevokeSessions = true;
        target.isActive = body.isActive;
      }
      if (body.role !== undefined && callerIsSuper) {
        const nextRole = normalizeRole(String(body.role));
        if (nextRole !== normalizeRole(target.role)) shouldRevokeSessions = true;
        target.role = nextRole;
      }
      if (body.password && String(body.password).length >= 6) {
        target.passwordHash = await hashPassword(String(body.password));
        shouldRevokeSessions = true;
      }

      store.users[idx] = target;
      writeLocalStore(store);

      let revokedSessionsCount = 0;
      if (shouldRevokeSessions) {
        revokedSessionsCount = await revokeAllUserSessions(numId);
      }

      return NextResponse.json({
        user: {
          id: target.id,
          username: target.username,
          name: target.name,
          role: normalizeRole(target.role),
          unit: target.unit,
          isActive: target.isActive,
          createdAt: target.createdAt,
        },
        ...(shouldRevokeSessions ? { revokedSessionsCount } : {}),
      });
    }

    const target = await prisma.adminUser.findUnique({ where: { id: numId } });
    if (!target) {
      return NextResponse.json({ error: 'Akun tidak ditemukan' }, { status: 404 });
    }

    const targetRole = normalizeRole(target.role);

    if (!callerIsSuper && targetRole !== 'kontributor_siswa') {
      return NextResponse.json(
        { error: 'Hanya Super Admin yang dapat mengubah akun Guru atau Super Admin' },
        { status: 403 }
      );
    }
    if (scopedPembina && !matchesAnyUnit(admin.unit, target.unit)) {
      return NextResponse.json(
        { error: 'Anda hanya dapat mengelola akun siswa dari ekstrakurikuler/OSIS binaan Anda' },
        { status: 403 }
      );
    }

    if (body.isActive === false && target.id === admin.userId) {
      return NextResponse.json(
        { error: 'Anda tidak dapat menonaktifkan akun Anda sendiri' },
        { status: 400 }
      );
    }

    let shouldRevokeSessions = Boolean(body.revokeSessions);
    const data: Record<string, unknown> = {};
    if (body.name !== undefined && String(body.name).trim()) {
      data.name = String(body.name).trim();
    }
    if (body.unit !== undefined) {
      data.unit = String(body.unit).trim();
    }
    if (typeof body.isActive === 'boolean') {
      if (body.isActive === false) shouldRevokeSessions = true;
      data.isActive = body.isActive;
    }
    if (body.role !== undefined && callerIsSuper) {
      const nextRole = normalizeRole(String(body.role));
      if (nextRole !== targetRole) shouldRevokeSessions = true;
      data.role = nextRole;
    }
    if (body.password && String(body.password).length >= 6) {
      data.passwordHash = await hashPassword(String(body.password));
      shouldRevokeSessions = true;
    }

    const updated =
      Object.keys(data).length > 0
        ? await prisma.adminUser.update({
            where: { id: numId },
            data,
            select: {
              id: true,
              username: true,
              name: true,
              role: true,
              unit: true,
              isActive: true,
              createdAt: true,
            },
          })
        : {
            id: target.id,
            username: target.username,
            name: target.name,
            role: target.role,
            unit: target.unit,
            isActive: target.isActive,
            createdAt: target.createdAt,
          };

    let revokedSessionsCount = 0;
    if (shouldRevokeSessions) {
      revokedSessionsCount = await revokeAllUserSessions(numId);
    }

    return NextResponse.json({
      user: {
        ...updated,
        role: normalizeRole(updated.role),
        createdAt: updated.createdAt.toISOString(),
      },
      ...(shouldRevokeSessions ? { revokedSessionsCount } : {}),
    });
  } catch (err) {
    console.error('Update user error:', err);
    return NextResponse.json({ error: 'Gagal memperbarui akun' }, { status: 500 });
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (!canApproveContent(admin.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const { id } = await context.params;
  const numId = Number(id);
  if (!Number.isFinite(numId)) {
    return NextResponse.json({ error: 'ID tidak valid' }, { status: 400 });
  }

  try {
    if (isLocalFallbackMode()) {
      const store = readLocalStore();
      const target = store.users.find((u) => u.id === numId);
      if (!target) {
        return NextResponse.json({ error: 'Akun tidak ditemukan' }, { status: 404 });
      }
      if (target.id === admin.userId) {
        return NextResponse.json(
          { error: 'Tidak dapat menghapus akun yang sedang aktif dipakai' },
          { status: 400 }
        );
      }
      if (!isSuperAdmin(admin.role) && normalizeRole(target.role) !== 'kontributor_siswa') {
        return NextResponse.json(
          { error: 'Admin Guru hanya dapat menghapus akun Kontributor Siswa' },
          { status: 403 }
        );
      }
      if (
        isScopedPembina(admin.role, admin.unit, admin.externalRole) &&
        !matchesAnyUnit(admin.unit, target.unit)
      ) {
        return NextResponse.json(
          { error: 'Anda hanya dapat menghapus akun siswa dari ekstrakurikuler/OSIS binaan Anda' },
          { status: 403 }
        );
      }
      await revokeAllUserSessions(numId);
      store.users = store.users.filter((u) => u.id !== numId);
      writeLocalStore(store);
      return NextResponse.json({ ok: true });
    }

    const target = await prisma.adminUser.findUnique({ where: { id: numId } });
    if (!target) {
      return NextResponse.json({ error: 'Akun tidak ditemukan' }, { status: 404 });
    }
    if (target.id === admin.userId) {
      return NextResponse.json(
        { error: 'Tidak dapat menghapus akun yang sedang aktif dipakai' },
        { status: 400 }
      );
    }
    if (!isSuperAdmin(admin.role) && normalizeRole(target.role) !== 'kontributor_siswa') {
      return NextResponse.json(
        { error: 'Admin Guru hanya dapat menghapus akun Kontributor Siswa' },
        { status: 403 }
      );
    }
    if (
      isScopedPembina(admin.role, admin.unit, admin.externalRole) &&
      !matchesAnyUnit(admin.unit, target.unit)
    ) {
      return NextResponse.json(
        { error: 'Anda hanya dapat menghapus akun siswa dari ekstrakurikuler/OSIS binaan Anda' },
        { status: 403 }
      );
    }

    await prisma.adminUser.delete({ where: { id: numId } });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: 'Gagal menghapus akun' }, { status: 500 });
  }
}
