import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { prisma } from '@/lib/prisma';
import { isLocalFallbackMode, readLocalStore, writeLocalStore } from '@/lib/localStore';
import {
  createSessionToken,
  hashPassword,
  normalizeRole,
  SESSION_COOKIE_NAME,
  verifyPassword,
} from '@/lib/auth';
import { buildSimakApiUrl, formatUnits } from '@/lib/simak';

interface SimakVerifyResponse {
  valid: boolean;
  external_id?: string;
  name?: string;
  username?: string;
  role?: string;
  is_active?: boolean;
  extracurriculars?: Array<{ external_id: string; name: string; unit_type?: string; role: string }>;
  message?: string;
}

function deriveLocalRole(verification: SimakVerifyResponse): {
  localRole: 'admin_guru' | 'kontributor_siswa';
  externalRole: string;
} {
  const extras = Array.isArray(verification.extracurriculars) ? verification.extracurriculars : [];
  const isStaff =
    ['guru', 'pegawai', 'admin_kesiswaan', 'admin_humas'].includes(verification.role || '') ||
    extras.some((extra) => extra.role === 'pembina');

  if (isStaff) {
    return { localRole: 'admin_guru', externalRole: 'pembina' };
  }

  const hasKetua = extras.some((extra) => extra.role === 'ketua');
  return {
    localRole: 'kontributor_siswa',
    externalRole: hasKetua ? 'ketua' : 'pengelola_konten',
  };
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

    const simakUrl = buildSimakApiUrl('/v1/integration/web-dosman/auth/verify');
    const apiKey = String(process.env.SIMAK_API_KEY || '').trim();
    const shouldVerifyWithSimak = Boolean(
      localUser ? 'externalSource' in localUser && localUser.externalSource === 'simak' : simakUrl && apiKey
    );

    let effectiveUser: {
      id: number;
      username: string;
      name: string;
      role: string;
      unit: string;
    } | null = null;

    if (shouldVerifyWithSimak) {
      if (!simakUrl || !apiKey) {
        return NextResponse.json(
          { error: 'Integrasi SIMAK belum dikonfigurasi. Hubungi Administrator.' },
          { status: 503 }
        );
      }

      let response: Response;
      try {
        response = await fetch(simakUrl, {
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

      const verification = (await response.json().catch(() => null)) as SimakVerifyResponse | null;
      if (!response.ok || !verification?.valid) {
        if (response.status === 401) {
          return NextResponse.json({ error: 'Username atau password salah' }, { status: 401 });
        }
        if (response.status === 403) {
          if (localUser && 'externalSource' in localUser && localUser.externalSource === 'simak') {
            if (isLocalFallbackMode()) {
              const store = readLocalStore();
              const target = store.users.find((u) => u.id === localUser.id);
              if (target) {
                target.isActive = false;
                writeLocalStore(store);
              }
            } else {
              await prisma.adminUser.update({
                where: { id: localUser.id },
                data: { isActive: false },
              });
            }
          }
          return NextResponse.json(
            { error: verification?.message || 'Akun tidak berhak mengelola konten Web DOSMAN' },
            { status: 403 }
          );
        }
        return NextResponse.json({ error: 'Verifikasi akun SIMAK gagal' }, { status: 502 });
      }

      const extras = Array.isArray(verification.extracurriculars)
        ? verification.extracurriculars
        : [];
      const unit = formatUnits(extras.map((extra) => extra.name));

      if (verification.is_active === false || !unit) {
        return NextResponse.json(
          { error: 'Akun ini belum aktif sebagai pengurus atau pembina unit di SIMAK.' },
          { status: 403 }
        );
      }

      const { localRole, externalRole } = deriveLocalRole(verification);
      const canonicalUsername = String(verification.username || localUser?.username || username).trim();
      const externalId = verification.external_id ? String(verification.external_id) : localUser?.externalId || '';
      const displayName = String(verification.name || localUser?.name || canonicalUsername).trim();

      if (isLocalFallbackMode()) {
        const store = readLocalStore();
        let target =
          (externalId
            ? store.users.find((u) => u.externalSource === 'simak' && u.externalId === externalId)
            : undefined) ||
          store.users.find((u) => u.username === canonicalUsername) ||
          (localUser ? store.users.find((u) => u.id === localUser.id) : undefined);

        if (target) {
          target.username = canonicalUsername;
          target.name = displayName;
          target.role = localRole;
          target.unit = unit;
          target.isActive = true;
          target.externalSource = 'simak';
          target.externalId = externalId;
          target.externalRole = externalRole;
          target.lastSyncedAt = new Date().toISOString();
        } else {
          target = {
            id: store.nextIds.user++,
            username: canonicalUsername,
            name: displayName,
            passwordHash: await hashPassword(crypto.randomBytes(24).toString('hex')),
            role: localRole,
            unit,
            isActive: true,
            createdAt: new Date().toISOString(),
            externalSource: 'simak',
            externalId,
            externalRole,
            lastSyncedAt: new Date().toISOString(),
          };
          store.users.unshift(target);
        }
        writeLocalStore(store);
        effectiveUser = target;
      } else {
        const existingByExternal = externalId
          ? await prisma.adminUser.findFirst({
              where: { externalSource: 'simak', externalId },
            })
          : null;
        const existingByUsername = existingByExternal
          ? existingByExternal
          : await prisma.adminUser.findUnique({ where: { username: canonicalUsername } });
        const matched = localUser || existingByExternal || existingByUsername;

        if (matched) {
          effectiveUser = await prisma.adminUser.update({
            where: { id: matched.id },
            data: {
              username: canonicalUsername,
              name: displayName,
              role: localRole,
              unit,
              isActive: true,
              externalSource: 'simak',
              externalId: externalId || matched.externalId,
              externalRole,
              lastSyncedAt: new Date(),
            },
            select: {
              id: true,
              username: true,
              name: true,
              role: true,
              unit: true,
            },
          });
        } else {
          effectiveUser = await prisma.adminUser.create({
            data: {
              username: canonicalUsername,
              name: displayName,
              passwordHash: await hashPassword(crypto.randomBytes(24).toString('hex')),
              role: localRole,
              unit,
              isActive: true,
              externalSource: 'simak',
              externalId,
              externalRole,
              lastSyncedAt: new Date(),
            },
            select: {
              id: true,
              username: true,
              name: true,
              role: true,
              unit: true,
            },
          });
        }
      }
    } else {
      if (!localUser) {
        return NextResponse.json({ error: 'Username atau password salah' }, { status: 401 });
      }
      if (localUser.isActive === false) {
        return NextResponse.json(
          { error: 'Akun ini sedang dinonaktifkan. Hubungi Admin Guru/IT.' },
          { status: 403 }
        );
      }
      if (!(await verifyPassword(password, localUser.passwordHash))) {
        return NextResponse.json({ error: 'Username atau password salah' }, { status: 401 });
      }
      effectiveUser = {
        id: localUser.id,
        username: localUser.username,
        name: localUser.name,
        role: localUser.role,
        unit: localUser.unit,
      };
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
