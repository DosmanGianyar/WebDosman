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
} from '@/lib/auth';
import { matchesAnyUnit, parseUnits } from '@/lib/simak';

const MAX_STUDENT_MANAGERS_PER_UNIT = 3;

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (!canApproveContent(admin.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const scopedPembina = isScopedPembina(admin.role, admin.unit, admin.externalRole);

  if (isLocalFallbackMode()) {
    const store = readLocalStore();
    const filtered = scopedPembina
      ? store.users.filter(
          (u) => normalizeRole(u.role) === 'kontributor_siswa' && matchesAnyUnit(admin.unit, u.unit)
        )
      : store.users;
    return NextResponse.json({
      users: filtered.map((u) => ({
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
    where: scopedPembina
      ? { role: 'kontributor_siswa' }
      : { role: { not: 'admin_kegiatan' } },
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

  const visibleRows = scopedPembina
    ? rows.filter((u) => matchesAnyUnit(admin.unit, u.unit))
    : rows;

  return NextResponse.json({
    users: visibleRows.map((u) => ({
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
    if (requestedRole === 'admin_kegiatan') {
      return NextResponse.json(
        { error: 'Akun Admin Kegiatan dibuat melalui menu Kegiatan & Lomba agar terikat ke kegiatan tertentu.' },
        { status: 400 }
      );
    }

    if (!username || username.length < 3 || !name || password.length < 6) {
      return NextResponse.json(
        { error: 'Username (min. 3 karakter), nama, dan password (min. 6 karakter) wajib diisi' },
        { status: 400 }
      );
    }

    const callerIsSuper = isSuperAdmin(admin.role);
    const scopedPembina = isScopedPembina(admin.role, admin.unit, admin.externalRole);
    if (!callerIsSuper && requestedRole !== 'kontributor_siswa') {
      return NextResponse.json(
        { error: 'Admin Guru atau Pembina hanya dapat membuat akun Kontributor Siswa / Ekskul' },
        { status: 403 }
      );
    }

    const resolvedUnit =
      unit || (requestedRole === 'kontributor_siswa' ? 'OSIS / Ekskul' : 'Guru Moderator');
    if (scopedPembina && !matchesAnyUnit(admin.unit, resolvedUnit)) {
      return NextResponse.json(
        { error: 'Pembina hanya dapat membuat akun siswa untuk ekstrakurikuler/OSIS binaan Anda' },
        { status: 403 }
      );
    }
    const passwordHash = await hashPassword(password);

    if (isLocalFallbackMode()) {
      const store = readLocalStore();
      if (store.users.some((u) => u.username === username)) {
        return NextResponse.json({ error: 'Username sudah digunakan' }, { status: 409 });
      }
      if (requestedRole === 'kontributor_siswa') {
        const targetUnits = parseUnits(resolvedUnit);
        for (const uName of targetUnits) {
          const activeCount = store.users.filter(
            (u) =>
              u.isActive &&
              normalizeRole(u.role) === 'kontributor_siswa' &&
              matchesAnyUnit(u.unit, uName)
          ).length;
          if (activeCount >= MAX_STUDENT_MANAGERS_PER_UNIT) {
            return NextResponse.json(
              {
                error: `Maksimal ${MAX_STUDENT_MANAGERS_PER_UNIT} siswa pengelola konten aktif untuk unit ${uName}.`,
              },
              { status: 400 }
            );
          }
        }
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

    if (requestedRole === 'kontributor_siswa') {
      const targetUnits = parseUnits(resolvedUnit);
      if (targetUnits.length > 0) {
        const activeStudents = await prisma.adminUser.findMany({
          where: { role: 'kontributor_siswa', isActive: true },
          select: { unit: true },
        });
        for (const uName of targetUnits) {
          const activeCount = activeStudents.filter((u) => matchesAnyUnit(u.unit, uName)).length;
          if (activeCount >= MAX_STUDENT_MANAGERS_PER_UNIT) {
            return NextResponse.json(
              {
                error: `Maksimal ${MAX_STUDENT_MANAGERS_PER_UNIT} siswa pengelola konten aktif untuk unit ${uName}.`,
              },
              { status: 400 }
            );
          }
        }
      }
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
