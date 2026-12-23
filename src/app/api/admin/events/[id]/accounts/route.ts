import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { canManageGlobalAdmin, hashPassword, requireAdmin } from '@/lib/auth';

export async function GET(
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

  const accounts = await prisma.adminUser.findMany({
    where: { role: 'admin_kegiatan', managedEventId: eventId },
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      username: true,
      name: true,
      isActive: true,
      createdAt: true,
    },
  });

  return NextResponse.json({
    accounts: accounts.map((a) => ({ ...a, createdAt: a.createdAt.toISOString() })),
  });
}

export async function POST(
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
    const event = await prisma.competitionEvent.findUnique({ where: { id: eventId } });
    if (!event) {
      return NextResponse.json({ error: 'Kegiatan tidak ditemukan.' }, { status: 404 });
    }

    const body = await req.json();
    const username = String(body.username || '')
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9._-]/g, '');
    const name = String(body.name || '').trim().slice(0, 120);
    const password = String(body.password || '');

    if (!username || username.length < 3) {
      return NextResponse.json(
        { error: 'Username minimal 3 karakter (huruf kecil, angka, titik, strip, garis bawah).' },
        { status: 400 }
      );
    }
    if (!name || name.length < 2) {
      return NextResponse.json({ error: 'Nama pengelola wajib diisi.' }, { status: 400 });
    }
    if (password.length < 6) {
      return NextResponse.json({ error: 'Password minimal 6 karakter.' }, { status: 400 });
    }

    const existingUser = await prisma.adminUser.findUnique({ where: { username } });
    if (existingUser) {
      return NextResponse.json({ error: `Username "${username}" sudah digunakan.` }, { status: 409 });
    }

    const passwordHash = await hashPassword(password);
    const created = await prisma.adminUser.create({
      data: {
        username,
        name,
        passwordHash,
        role: 'admin_kegiatan',
        unit: `Panitia ${event.name}`.slice(0, 180),
        isActive: true,
        externalSource: '',
        externalId: '',
        externalRole: 'admin_kegiatan',
        managedEventId: event.id,
      },
      select: {
        id: true,
        username: true,
        name: true,
        isActive: true,
        createdAt: true,
      },
    });

    return NextResponse.json(
      {
        account: {
          ...created,
          createdAt: created.createdAt.toISOString(),
        },
      },
      { status: 201 }
    );
  } catch (err) {
    console.error('Create event account error:', err);
    return NextResponse.json({ error: 'Gagal membuat akun panitia kegiatan.' }, { status: 500 });
  }
}
