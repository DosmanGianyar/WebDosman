import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { isLocalFallbackMode, readLocalStore } from '@/lib/localStore';
import { requireAdmin, verifyPassword } from '@/lib/auth';
import { canModerateAllContent } from '@/lib/roles';
import { buildSimakApiUrl } from '@/lib/simak';
import { checkRateLimit } from '@/lib/tracerStudyServer';

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (!canModerateAllContent(admin.role, admin.unit, admin.externalRole)) {
    return NextResponse.json(
      { error: 'Hanya Admin Sekolah atau Admin Artikel yang dapat membuka kode pembaruan.' },
      { status: 403 }
    );
  }

  const { id } = await context.params;
  const numId = Number(id);
  if (!Number.isInteger(numId) || numId < 1) {
    return NextResponse.json({ error: 'ID data alumni tidak valid.' }, { status: 400 });
  }

  const rl = checkRateLimit(`reveal-tracer-code:${admin.userId}`, 10, 15 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'Terlalu banyak percobaan membuka kode. Coba lagi 15 menit lagi.' },
      { status: 429 }
    );
  }

  try {
    const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    const password = String(body.password || '');
    if (!password) {
      return NextResponse.json(
        { error: 'Password admin wajib diisi untuk melihat kode.' },
        { status: 400 }
      );
    }

    if (isLocalFallbackMode()) {
      const store = readLocalStore();
      const dbUser = store.users.find((u) => u.id === admin.userId);
      if (!dbUser || !dbUser.isActive) {
        return NextResponse.json({ error: 'Akun admin tidak aktif.' }, { status: 403 });
      }
      if (dbUser.externalSource === 'simak') {
        const simakUrl = buildSimakApiUrl('/v1/integration/web-dosman/auth/verify');
        const apiKey = String(process.env.SIMAK_API_KEY || '').trim();
        if (!simakUrl || !apiKey) {
          return NextResponse.json(
            { error: 'Integrasi SIMAK belum dikonfigurasi.' },
            { status: 503 }
          );
        }
        const res = await fetch(simakUrl, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'X-Integration-Key': apiKey,
          },
          body: JSON.stringify({ login: dbUser.username, password }),
          cache: 'no-store',
          signal: AbortSignal.timeout(10_000),
        });
        const json = (await res.json().catch(() => null)) as { valid?: boolean } | null;
        if (!res.ok || !json?.valid) {
          return NextResponse.json({ error: 'Password admin salah.' }, { status: 403 });
        }
      } else {
        const valid = await verifyPassword(password, dbUser.passwordHash);
        if (!valid) {
          return NextResponse.json({ error: 'Password admin salah.' }, { status: 403 });
        }
      }

      const record = (store.alumniTracers || []).find((a) => a.id === numId);
      if (!record) {
        return NextResponse.json({ error: 'Data alumni tidak ditemukan.' }, { status: 404 });
      }
      if (!record.editCode) {
        return NextResponse.json(
          { error: 'Kode pembaruan belum tersimpan untuk alumni ini. Gunakan tombol Buat Kode Baru.' },
          { status: 404 }
        );
      }
      return NextResponse.json({ ok: true, id: record.id, editCode: record.editCode });
    }

    const dbUser = await prisma.adminUser.findUnique({
      where: { id: admin.userId },
      select: {
        id: true,
        username: true,
        passwordHash: true,
        isActive: true,
        externalSource: true,
      },
    });
    if (!dbUser || !dbUser.isActive) {
      return NextResponse.json({ error: 'Akun admin tidak aktif.' }, { status: 403 });
    }

    if (dbUser.externalSource === 'simak') {
      const simakUrl = buildSimakApiUrl('/v1/integration/web-dosman/auth/verify');
      const apiKey = String(process.env.SIMAK_API_KEY || '').trim();
      if (!simakUrl || !apiKey) {
        return NextResponse.json(
          { error: 'Integrasi SIMAK belum dikonfigurasi.' },
          { status: 503 }
        );
      }
      const res = await fetch(simakUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Integration-Key': apiKey,
        },
        body: JSON.stringify({ login: dbUser.username, password }),
        cache: 'no-store',
        signal: AbortSignal.timeout(10_000),
      });
      const json = (await res.json().catch(() => null)) as { valid?: boolean } | null;
      if (!res.ok || !json?.valid) {
        return NextResponse.json({ error: 'Password admin salah.' }, { status: 403 });
      }
    } else {
      const valid = await verifyPassword(password, dbUser.passwordHash);
      if (!valid) {
        return NextResponse.json({ error: 'Password admin salah.' }, { status: 403 });
      }
    }

    const record = await prisma.alumniTracer.findUnique({
      where: { id: numId },
      select: { id: true, editCode: true },
    });
    if (!record) {
      return NextResponse.json({ error: 'Data alumni tidak ditemukan.' }, { status: 404 });
    }
    if (!record.editCode) {
      return NextResponse.json(
        { error: 'Kode pembaruan belum tersimpan untuk alumni ini. Gunakan tombol Buat Kode Baru.' },
        { status: 404 }
      );
    }

    return NextResponse.json({ ok: true, id: record.id, editCode: record.editCode });
  } catch (err) {
    console.error(`POST /api/tracer-study/${numId}/reveal-code error:`, err);
    return NextResponse.json(
      { error: 'Gagal memverifikasi password atau mengambil kode pembaruan.' },
      { status: 500 }
    );
  }
}
