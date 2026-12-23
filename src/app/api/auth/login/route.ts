import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { prisma } from '@/lib/prisma';
import { isLocalFallbackMode, readLocalStore, writeLocalStore } from '@/lib/localStore';
import {
  createUserSession,
  hashPassword,
  normalizeRole,
  revokeAllUserSessions,
  verifyPassword,
} from '@/lib/auth';
import {
  checkLoginRateLimit,
  clearLoginFailures,
  getClientIp,
  recordLoginFailure,
} from '@/lib/rateLimit';
import { buildSimakApiUrl, formatUnits } from '@/lib/simak';

interface SimakVerifyResponse {
  valid: boolean;
  external_id?: string;
  name?: string;
  username?: string;
  role?: string;
  is_active?: boolean;
  is_article_admin?: boolean;
  extracurriculars?: Array<{ external_id: string; name: string; unit_type?: string; role: string }>;
  message?: string;
}

function deriveLocalRole(verification: SimakVerifyResponse): {
  localRole: 'admin_guru' | 'kontributor_siswa';
  externalRole: string;
} {
  if (verification.is_article_admin) {
    return { localRole: 'admin_guru', externalRole: 'admin_artikel' };
  }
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

    const ipAddress = getClientIp(req);
    const userAgent = (req.headers.get('user-agent') || '').slice(0, 255);
    const rateCheck = checkLoginRateLimit(ipAddress, username);
    if (!rateCheck.allowed) {
      return NextResponse.json(
        {
          error: `Terlalu banyak percobaan login gagal. Silakan coba lagi dalam ${Math.ceil(rateCheck.retryAfterSeconds / 60)} menit.`,
        },
        {
          status: 429,
          headers: { 'Retry-After': String(rateCheck.retryAfterSeconds) },
        }
      );
    }

    const localUser = isLocalFallbackMode()
      ? readLocalStore().users.find((u) => u.username === username) || null
      : await prisma.adminUser.findUnique({
          where: { username },
          include: {
            managedEvent: {
              select: { id: true, slug: true, name: true, isActive: true },
            },
          },
        });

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
      managedEventId?: number | null;
      managedEventSlug?: string;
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
          recordLoginFailure(ipAddress, username);
          return NextResponse.json({ error: 'Username atau password salah' }, { status: 401 });
        }
        if (response.status === 403) {
          recordLoginFailure(ipAddress, username);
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
            await revokeAllUserSessions(localUser.id);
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
      const extraUnitNames = extras.map((extra) => extra.name);
      if (verification.is_article_admin && !extraUnitNames.includes('Admin Artikel')) {
        extraUnitNames.unshift('Admin Artikel');
      }
      const unit = formatUnits(extraUnitNames);

      if (verification.is_active === false || !unit) {
        recordLoginFailure(ipAddress, username);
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
        recordLoginFailure(ipAddress, username);
        return NextResponse.json({ error: 'Username atau password salah' }, { status: 401 });
      }
      if (localUser.isActive === false) {
        recordLoginFailure(ipAddress, username);
        return NextResponse.json(
          { error: 'Akun ini sedang dinonaktifkan. Hubungi Admin Guru/IT.' },
          { status: 403 }
        );
      }
      if (!(await verifyPassword(password, localUser.passwordHash))) {
        recordLoginFailure(ipAddress, username);
        return NextResponse.json({ error: 'Username atau password salah' }, { status: 401 });
      }
      if (normalizeRole(localUser.role) === 'admin_kegiatan') {
        const managedEvent =
          'managedEvent' in localUser ? localUser.managedEvent : null;
        if (!managedEvent || !managedEvent.slug) {
          recordLoginFailure(ipAddress, username);
          return NextResponse.json(
            { error: 'Akun panitia ini belum terhubung ke kegiatan mana pun. Hubungi Admin Web.' },
            { status: 403 }
          );
        }
        if (managedEvent.isActive === false) {
          recordLoginFailure(ipAddress, username);
          return NextResponse.json(
            { error: `Kegiatan "${managedEvent.name}" sedang dinonaktifkan oleh Admin Web.` },
            { status: 403 }
          );
        }
      }
      effectiveUser = {
        id: localUser.id,
        username: localUser.username,
        name: localUser.name,
        role: localUser.role,
        unit: localUser.unit,
        managedEventId: 'managedEventId' in localUser ? localUser.managedEventId ?? null : null,
        managedEventSlug:
          'managedEvent' in localUser && localUser.managedEvent
            ? localUser.managedEvent.slug
            : '',
      };
    }

    const normalizedRole = normalizeRole(effectiveUser.role);
    const unit = effectiveUser.unit || '';
    const managedEventSlug = effectiveUser.managedEventSlug || '';
    const redirectTo =
      normalizedRole === 'admin_kegiatan' && managedEventSlug
        ? `/panel-kegiatan/${encodeURIComponent(managedEventSlug)}`
        : normalizedRole === 'kontributor_siswa'
          ? '/kontributor'
          : '/admin';

    clearLoginFailures(ipAddress, username);
    // Satu akun = satu sesi aktif di seluruh peran (Siswa, Guru, Pembina, Admin, Super Admin, Admin Kegiatan)
    await revokeAllUserSessions(effectiveUser.id);
    await createUserSession(
      {
        id: effectiveUser.id,
        username: effectiveUser.username,
        name: effectiveUser.name,
        role: normalizedRole,
        unit,
      },
      { ipAddress, userAgent }
    );

    return NextResponse.json({
      redirectTo,
      user: {
        id: effectiveUser.id,
        username: effectiveUser.username,
        name: effectiveUser.name,
        role: normalizedRole,
        unit,
        managedEventId: effectiveUser.managedEventId ?? null,
        managedEventSlug,
      },
    });
  } catch (err) {
    console.error('Login error:', err);
    return NextResponse.json({ error: 'Gagal memproses login' }, { status: 500 });
  }
}
