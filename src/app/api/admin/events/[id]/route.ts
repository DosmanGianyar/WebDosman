import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { canManageGlobalAdmin, requireAdmin, revokeAllUserSessions } from '@/lib/auth';
import { sanitizeEventSlug } from '@/lib/competitionEvents';

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!canManageGlobalAdmin(admin.role, admin.unit, admin.externalRole)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const { id } = await context.params;
  const eventId = Number(id);
  if (!Number.isInteger(eventId) || eventId < 1) {
    return NextResponse.json({ error: 'ID kegiatan tidak valid.' }, { status: 400 });
  }

  try {
    const existing = await prisma.competitionEvent.findUnique({ where: { id: eventId } });
    if (!existing) {
      return NextResponse.json({ error: 'Kegiatan tidak ditemukan.' }, { status: 404 });
    }

    const body = await req.json();
    const data: Record<string, unknown> = {};

    if (typeof body.name === 'string' && body.name.trim().length >= 3) {
      data.name = body.name.trim().slice(0, 191);
    }
    if (typeof body.tagline === 'string') {
      data.tagline = body.tagline.trim().slice(0, 255);
    }
    if (body.year !== undefined) {
      const y = Number(body.year);
      if (Number.isInteger(y) && y >= 2020 && y <= 2100) data.year = y;
    }
    if (typeof body.slug === 'string' && body.slug.trim()) {
      const nextSlug = sanitizeEventSlug(body.slug);
      if (!nextSlug || nextSlug.length < 2) {
        return NextResponse.json({ error: 'Slug URL tidak valid.' }, { status: 400 });
      }
      if (nextSlug !== existing.slug) {
        const dup = await prisma.competitionEvent.findUnique({ where: { slug: nextSlug } });
        if (dup) {
          return NextResponse.json({ error: `Slug "${nextSlug}" sudah dipakai.` }, { status: 409 });
        }
        data.slug = nextSlug;
      }
    }
    if (typeof body.isActive === 'boolean') {
      data.isActive = body.isActive;
    }
    if (typeof body.registrationOpen === 'boolean') {
      data.registrationOpen = body.registrationOpen;
    }

    const updated = await prisma.competitionEvent.update({
      where: { id: eventId },
      data,
    });

    // Jika kegiatan dinonaktifkan, cabut sesi aktif semua panitia kegiatan ini
    if (body.isActive === false) {
      const managers = await prisma.adminUser.findMany({
        where: { role: 'admin_kegiatan', managedEventId: eventId },
        select: { id: true },
      });
      for (const m of managers) {
        await revokeAllUserSessions(m.id);
      }
    }

    return NextResponse.json({ event: updated });
  } catch (err) {
    console.error('Update competition event error:', err);
    return NextResponse.json({ error: 'Gagal memperbarui kegiatan.' }, { status: 500 });
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!canManageGlobalAdmin(admin.role, admin.unit, admin.externalRole)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const { id } = await context.params;
  const eventId = Number(id);
  if (!Number.isInteger(eventId) || eventId < 1) {
    return NextResponse.json({ error: 'ID kegiatan tidak valid.' }, { status: 400 });
  }

  try {
    const existing = await prisma.competitionEvent.findUnique({
      where: { id: eventId },
      include: { _count: { select: { registrations: true } } },
    });
    if (!existing) {
      return NextResponse.json({ error: 'Kegiatan tidak ditemukan.' }, { status: 404 });
    }
    if (existing._count.registrations > 0) {
      return NextResponse.json(
        {
          error: `Kegiatan ini sudah memiliki ${existing._count.registrations} pendaftar. Nonaktifkan saja kegiatan ini atau hapus data pendaftar terlebih dahulu.`,
        },
        { status: 400 }
      );
    }

    const managers = await prisma.adminUser.findMany({
      where: { role: 'admin_kegiatan', managedEventId: eventId },
      select: { id: true },
    });
    for (const m of managers) {
      await revokeAllUserSessions(m.id);
    }

    await prisma.adminUser.deleteMany({
      where: { role: 'admin_kegiatan', managedEventId: eventId },
    });
    await prisma.competitionEvent.delete({ where: { id: eventId } });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('Delete competition event error:', err);
    return NextResponse.json({ error: 'Gagal menghapus kegiatan.' }, { status: 500 });
  }
}
