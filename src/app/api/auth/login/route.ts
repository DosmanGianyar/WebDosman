import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { isLocalFallbackMode, readLocalStore, writeLocalStore } from '@/lib/localStore';
import {
  createSessionToken,
  normalizeRole,
  SESSION_COOKIE_NAME,
  verifyPassword,
} from '@/lib/auth';

interface SimakVerifyResponse {
  valid: boolean;
  external_id?: string;
  name?: string;
  username?: string;
  role?: string;
  is_active?: boolean;
  extracurriculars?: Array<{ external_id: string; name: string; role: string }>;
  message?: string;
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const username = String(body.username || '').trim();
    const password = String(body.password || '');

    if (!username || !password) {
      return NextResponse.json({ error: 'Username dan password wajib diisi' }, { status: 400 });
    }

    const localUser = isLocalFallbackMode()
      ? readLocalStore().users.find((u) => u.username === username) || null
      : await prisma.adminUser.findUnique({ where: { username } });

    if (!localUser) {
      return NextResponse.json({ error: 'Username atau password salah' }, { status: 401 });
    }

    if (localUser.isActive === false) {
      return NextResponse.json(
        { error: 'Akun ini sedang dinonaktifkan. Hubungi Admin Guru/IT.' },
        { status: 403 }
      );
    }

    let effectiveUser: {
      id: number;
      username: string;
      name: string;
      role: string;
      unit: string;
    } = {
      id: localUser.id,
      username: localUser.username,
      name: localUser.name,
      role: localUser.role,
      unit: localUser.unit,
    };

    if ('externalSource' in localUser && localUser.externalSource === 'simak') {
      const baseUrl = String(process.env.SIMAK_API_BASE_URL || '').replace(/\/+$/, '');
      const apiKey = String(process.env.SIMAK_API_KEY || '');

      if (!baseUrl || !apiKey) {
        return NextResponse.json(
          { error: 'Integrasi SIMAK belum dikonfigurasi. Hubungi Administrator.' },
          { status: 503 }
        );
      }

      let response: Response;
      try {
        response = await fetch(`${baseUrl}/v1/integration/web-dosman/auth/verify`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Integration-Key': apiKey,
          },
          body: JSON.stringify({ login: username, password }),
          cache: 'no-store',
          signal: AbortSignal.timeout(10000),
        });
      } catch {
        return NextResponse.json(
          { error: 'SIMAK sedang tidak dapat dihubungi. Silakan coba kembali.' },
          { status: 503 }
        );
      }

      const verification = await response.json().catch(() => null) as SimakVerifyResponse | null;
      if (!response.ok || !verification?.valid) {
        if (response.status === 401) {
          return NextResponse.json({ error: 'Username atau password salah' }, { status: 401 });
        }
        if (response.status === 403) {
          return NextResponse.json(
            { error: verification?.message || 'Akun tidak berhak mengelola konten Web DOSMAN' },
            { status: 403 }
          );
        }
        return NextResponse.json({ error: 'Verifikasi akun SIMAK gagal' }, { status: 502 });
      }

      if (verification.is_active === false) {
        return NextResponse.json(
          { error: 'Akun ini sedang dinonaktifkan di SIMAK.' },
          { status: 403 }
        );
      }

      const extras = Array.isArray(verification.extracurriculars)
        ? verification.extracurriculars
        : [];
      const unit = extras.map((extra) => extra.name).filter(Boolean).join(', ');

      if (isLocalFallbackMode()) {
        const store = readLocalStore();
        const target = store.users.find((u) => u.id === localUser.id);
        if (target) {
          target.name = verification.name || target.name;
          target.unit = unit || target.unit;
          target.externalId = verification.external_id || target.externalId;
          target.lastSyncedAt = new Date().toISOString();
          writeLocalStore(store);
        }
        effectiveUser = target || localUser;
      } else {
        const updated = await prisma.adminUser.update({
          where: { id: localUser.id },
          data: {
            name: verification.name || localUser.name,
            unit: unit || localUser.unit,
            externalId: verification.external_id || localUser.externalId,
            lastSyncedAt: new Date(),
          },
          select: {
            id: true,
            username: true,
            name: true,
            role: true,
            unit: true,
            isActive: true,
            externalSource: true,
            externalId: true,
            externalRole: true,
            lastSyncedAt: true,
          },
        });
        effectiveUser = updated;
      }
    } else if (!(await verifyPassword(password, localUser.passwordHash))) {
      return NextResponse.json({ error: 'Username atau password salah' }, { status: 401 });
    }

    const normalizedRole = normalizeRole(effectiveUser.role);
    const unit = effectiveUser.unit || '';

    const token = createSessionToken({
      userId: effectiveUser.id,
      username: effectiveUser.username,
      name: effectiveUser.name,
      role: normalizedRole,
      unit,
    });

    const res = NextResponse.json({
      user: {
        id: effectiveUser.id,
        username: effectiveUser.username,
        name: effectiveUser.name,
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
