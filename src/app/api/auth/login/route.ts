import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { isLocalFallbackMode, readLocalStore } from '@/lib/localStore';
import {
  createSessionToken,
  normalizeRole,
  SESSION_COOKIE_NAME,
  verifyPassword,
} from '@/lib/auth';

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const username = String(body.username || '').trim();
    const password = String(body.password || '');

    if (!username || !password) {
      return NextResponse.json({ error: 'Username dan password wajib diisi' }, { status: 400 });
    }

    const user = isLocalFallbackMode()
      ? readLocalStore().users.find((u) => u.username === username) || null
      : await prisma.adminUser.findUnique({ where: { username } });

    if (!user || !(await verifyPassword(password, user.passwordHash))) {
      return NextResponse.json({ error: 'Username atau password salah' }, { status: 401 });
    }
    if (user.isActive === false) {
      return NextResponse.json(
        { error: 'Akun ini sedang dinonaktifkan. Hubungi Admin Guru/IT.' },
        { status: 403 }
      );
    }

    const normalizedRole = normalizeRole(user.role);
    const unit = user.unit || '';

    const token = createSessionToken({
      userId: user.id,
      username: user.username,
      name: user.name,
      role: normalizedRole,
      unit,
    });

    const res = NextResponse.json({
      user: {
        id: user.id,
        username: user.username,
        name: user.name,
        role: normalizedRole,
        unit,
      },
    });

    res.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.COOKIE_SECURE === 'true',
      path: '/',
      maxAge: 60 * 60 * 24 * 7,
    });

    return res;
  } catch (err) {
    console.error('Login error:', err);
    return NextResponse.json({ error: 'Gagal memproses login' }, { status: 500 });
  }
}
