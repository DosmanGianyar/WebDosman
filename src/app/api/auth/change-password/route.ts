import { NextResponse } from 'next/server';
import {
  getAdminSession,
  hashPassword,
  revokeAllUserSessions,
  verifyPassword,
} from '@/lib/auth';
import { isLocalFallbackMode, readLocalStore, writeLocalStore } from '@/lib/localStore';
import { prisma } from '@/lib/prisma';

export async function POST(req: Request) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  let body: {
    currentPassword?: unknown;
    newPassword?: unknown;
    confirmPassword?: unknown;
  };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Format data tidak valid.' }, { status: 400 });
  }

  const currentPassword =
    typeof body.currentPassword === 'string' ? body.currentPassword : '';
  const newPassword = typeof body.newPassword === 'string' ? body.newPassword : '';
  const confirmPassword =
    typeof body.confirmPassword === 'string' ? body.confirmPassword : undefined;

  if (!currentPassword) {
    return NextResponse.json(
      { error: 'Password saat ini wajib diisi.' },
      { status: 400 }
    );
  }
  if (!newPassword || newPassword.length < 6) {
    return NextResponse.json(
      { error: 'Password baru minimal 6 karakter.' },
      { status: 400 }
    );
  }
  if (newPassword.length > 128) {
    return NextResponse.json(
      { error: 'Password baru maksimal 128 karakter.' },
      { status: 400 }
    );
  }
  if (confirmPassword !== undefined && newPassword !== confirmPassword) {
    return NextResponse.json(
      { error: 'Konfirmasi password baru tidak cocok.' },
      { status: 400 }
    );
  }
  if (newPassword === currentPassword) {
    return NextResponse.json(
      { error: 'Password baru tidak boleh sama dengan password saat ini.' },
      { status: 400 }
    );
  }

  const localMode = isLocalFallbackMode();

  if (localMode) {
    const store = readLocalStore();
    const user = store.users.find((u) => u.id === session.userId);
    if (!user || user.isActive === false) {
      return NextResponse.json(
        { error: 'Akun tidak ditemukan atau nonaktif.' },
        { status: 401 }
      );
    }
    if (String(user.externalSource || '').trim().toLowerCase() === 'simak') {
      return NextResponse.json(
        {
          error:
            'Akun ini tersinkron dengan SIMAK DOSMAN. Silakan ganti password melalui aplikasi SIMAK DOSMAN.',
        },
        { status: 400 }
      );
    }
    const valid = await verifyPassword(currentPassword, user.passwordHash);
    if (!valid) {
      return NextResponse.json(
        { error: 'Password saat ini tidak sesuai.' },
        { status: 400 }
      );
    }
    user.passwordHash = await hashPassword(newPassword);
    writeLocalStore(store);

    const revokedOtherSessions = await revokeAllUserSessions(
      user.id,
      session.sessionId
    );

    return NextResponse.json({
      ok: true,
      message: 'Password berhasil diperbarui.',
      revokedOtherSessions,
    });
  }

  const user = await prisma.adminUser.findUnique({
    where: { id: session.userId },
    select: {
      id: true,
      passwordHash: true,
      externalSource: true,
      isActive: true,
    },
  });

  if (!user || !user.isActive) {
    return NextResponse.json(
      { error: 'Akun tidak ditemukan atau nonaktif.' },
      { status: 401 }
    );
  }

  if (String(user.externalSource || '').trim().toLowerCase() === 'simak') {
    return NextResponse.json(
      {
        error:
          'Akun ini tersinkron dengan SIMAK DOSMAN. Silakan ganti password melalui aplikasi SIMAK DOSMAN.',
      },
      { status: 400 }
    );
  }

  const valid = await verifyPassword(currentPassword, user.passwordHash);
  if (!valid) {
    return NextResponse.json(
      { error: 'Password saat ini tidak sesuai.' },
      { status: 400 }
    );
  }

  const nextHash = await hashPassword(newPassword);
  await prisma.adminUser.update({
    where: { id: user.id },
    data: { passwordHash: nextHash },
  });

  const revokedOtherSessions = await revokeAllUserSessions(
    user.id,
    session.sessionId
  );

  return NextResponse.json({
    ok: true,
    message: 'Password berhasil diperbarui.',
    revokedOtherSessions,
  });
}
