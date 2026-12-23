import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import {
  canManageGlobalAdmin,
  hashPassword,
  requireAdmin,
  revokeAllUserSessions,
} from '@/lib/auth';

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string; userId: string }> }
) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!canManageGlobalAdmin(admin.role, admin.unit, admin.externalRole)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const { id, userId } = await context.params;
  const eventId = Number(id);
  const uid = Number(userId);
  if (!Number.isInteger(eventId) || !Number.isInteger(uid)) {
    return NextResponse.json({ error: 'Parameter tidak valid.' }, { status: 400 });
  }

  const target = await prisma.adminUser.findFirst({
    where: { id: uid, role: 'admin_kegiatan', managedEventId: eventId },
  });
  if (!target) {
    return NextResponse.json({ error: 'Akun panitia tidak ditemukan.' }, { status: 404 });
  }

  const body = await req.json();
  const data: Record<string, unknown> = {};
  if (typeof body.name === 'string' && body.name.trim().length >= 2) {
    data.name = body.name.trim().slice(0, 120);
  }
  if (typeof body.isActive === 'boolean') {
    data.isActive = body.isActive;
  }
  if (typeof body.password === 'string' && body.password.length > 0) {
    if (body.password.length < 6) {
      return NextResponse.json({ error: 'Password baru minimal 6 karakter.' }, { status: 400 });
    }
    data.passwordHash = await hashPassword(body.password);
  }

  const updated = await prisma.adminUser.update({
    where: { id: uid },
    data,
    select: { id: true, username: true, name: true, isActive: true, createdAt: true },
  });

  if (body.isActive === false || (typeof body.password === 'string' && body.password.length >= 6)) {
    await revokeAllUserSessions(uid);
  }

  return NextResponse.json({
    account: { ...updated, createdAt: updated.createdAt.toISOString() },
  });
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string; userId: string }> }
) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!canManageGlobalAdmin(admin.role, admin.unit, admin.externalRole)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const { id, userId } = await context.params;
  const eventId = Number(id);
  const uid = Number(userId);
  if (!Number.isInteger(eventId) || !Number.isInteger(uid)) {
    return NextResponse.json({ error: 'Parameter tidak valid.' }, { status: 400 });
  }

  const target = await prisma.adminUser.findFirst({
    where: { id: uid, role: 'admin_kegiatan', managedEventId: eventId },
  });
  if (!target) {
    return NextResponse.json({ error: 'Akun panitia tidak ditemukan.' }, { status: 404 });
  }

  await revokeAllUserSessions(uid);
  await prisma.adminUser.delete({ where: { id: uid } });
  return NextResponse.json({ ok: true });
}
