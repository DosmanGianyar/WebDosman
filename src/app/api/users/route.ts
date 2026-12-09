import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { isLocalFallbackMode, readLocalStore, writeLocalStore } from '@/lib/localStore';
import {
  canApproveContent,
  hashPassword,
  isSuperAdmin,
  normalizeRole,
  requireAdmin,
} from '@/lib/auth';

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (!canApproveContent(admin.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  if (isLocalFallbackMode()) {
    const store = readLocalStore();
    return NextResponse.json({
      users: store.users.map((u) => ({
        id: u.id,
        username: u.username,
        name: u.name,
        role: normalizeRole(u.role),
        unit: u.unit,
        isActive: u.isActive,
        createdAt: u.createdAt,
      })),
    });
  }

  const rows = await prisma.adminUser.findMany({
    orderBy: { createdAt: 'desc' },
    select: {
      id: true,
      username: true,
      name: true,
      role: true,
      unit: true,
      isActive: true,
      createdAt: true,
      externalSource: true,
      externalId: true,
      externalRole: true,
      lastSyncedAt: true,
    },
  });

  return NextResponse.json({
    users: rows.map((u) => ({
      ...u,
      role: normalizeRole(u.role),
      createdAt: u.createdAt.toISOString(),
      lastSyncedAt: u.lastSyncedAt?.toISOString() || '',
    })),
  });
}

export async function POST(req: Request) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (!canApproveContent(admin.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  try {
    const body = await req.json();
    const username = String(body.username || '')
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9._-]/g, '');
    const name = String(body.name || '').trim();
    const password = String(body.password || '');
    const unit = String(body.unit || '').trim();
    const requestedRole = normalizeRole(String(body.role || 'kontributor_siswa'));

    if (!username || username.length < 3 || !name || password.length < 6) {
      return NextResponse.json(
        { error: 'Username (min. 3 karakter), nama, dan password (min. 6 karakter) wajib diisi' },
        { status: 400 }
      );
    }

    const callerIsSuper = isSuperAdmin(admin.role);
    if (!callerIsSuper && requestedRole !== 'kontributor_siswa') {
      return NextResponse.json(
        { error: 'Admin Guru hanya dapat membuat akun Kontributor Siswa / Ekskul' },
        { status: 403 }
      );
    }

    const resolvedUnit =
      unit || (requestedRole === 'kontributor_siswa' ? 'OSIS / Ekskul' : 'Guru Moderator');
    const passwordHash = await hashPassword(password);

    if (isLocalFallbackMode()) {
      const store = readLocalStore();
      if (store.users.some((u) => u.username === username)) {
        return NextResponse.json({ error: 'Username sudah digunakan' }, { status: 409 });
      }
      const id = store.nextIds.user++;
      const createdAt = new Date().toISOString();
      const record = {
        id,
        username,
        name,
        passwordHash,
        role: requestedRole,
        unit: resolvedUnit,
        isActive: true,
        createdAt,
        externalSource: '',
        externalId: '',
        externalRole: '',
        lastSyncedAt: '',
      };
      store.users.unshift(record);
      writeLocalStore(store);
      return NextResponse.json(
        {
          user: {
            id: record.id,
            username: record.username,
            name: record.name,
            role: record.role,
            unit: record.unit,
            isActive: record.isActive,
            createdAt: record.createdAt,
          },
        },
        { status: 201 }
      );
    }

    const existing = await prisma.adminUser.findUnique({ where: { username } });
    if (existing) {
      return NextResponse.json({ error: 'Username sudah digunakan' }, { status: 409 });
    }

    const user = await prisma.adminUser.create({
      data: {
        username,
        name,
        passwordHash,
        role: requestedRole,
        unit: resolvedUnit,
        isActive: true,
      },
      select: {
        id: true,
        username: true,
        name: true,
        role: true,
        unit: true,
        isActive: true,
        createdAt: true,
      },
    });

    return NextResponse.json(
      {
        user: {
          ...user,
          role: normalizeRole(user.role),
          createdAt: user.createdAt.toISOString(),
        },
      },
      { status: 201 }
    );
  } catch (err) {
    console.error('Create user error:', err);
    return NextResponse.json({ error: 'Gagal membuat akun pengguna' }, { status: 500 });
  }
}
