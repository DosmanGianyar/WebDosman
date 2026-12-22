import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { isLocalFallbackMode, readLocalStore, writeLocalStore } from '@/lib/localStore';
import { requireAdmin } from '@/lib/auth';
import { canModerateAllContent } from '@/lib/roles';
import { MIN_GRADUATION_YEAR, normalizePhone } from '@/lib/tracerStudy';
import { checkRateLimit, getClientIp } from '@/lib/tracerStudyServer';

const VALID_REQUEST_TYPES = new Set(['lupa_kode', 'koreksi_data', 'lainnya']);

function getHelpStatusPriority(status: string): number {
  if (status === 'open') return 0;
  if (status === 'code_sent') return 1;
  return 2;
}

function normalizeRequestType(raw: unknown): string {
  const val = String(raw || '').trim().toLowerCase();
  return VALID_REQUEST_TYPES.has(val) ? val : 'lupa_kode';
}

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (!canModerateAllContent(admin.role, admin.unit, admin.externalRole)) {
    return NextResponse.json(
      { error: 'Hanya Admin Sekolah atau Admin Artikel yang dapat mengakses permintaan bantuan.' },
      { status: 403 }
    );
  }

  try {
    if (isLocalFallbackMode()) {
      const store = readLocalStore();
      const helpList = [...(store.alumniHelpRequests || [])].sort((a, b) => {
        const pa = getHelpStatusPriority(a.status);
        const pb = getHelpStatusPriority(b.status);
        if (pa !== pb) return pa - pb;
        return b.id - a.id;
      });
      const alumniMap = new Map((store.alumniTracers || []).map((a) => [a.id, a]));
      const items = helpList.map((req) => {
        const matched = req.matchedAlumniId ? alumniMap.get(req.matchedAlumniId) : null;
        return {
          ...req,
          matchedAlumni: matched
            ? {
                id: matched.id,
                fullName: matched.fullName,
                graduationYear: matched.graduationYear,
                phone: matched.phone,
                editCode: '',
                hasEditCode: Boolean(String(matched.editCode || '').trim()),
                status: matched.status,
              }
            : null,
        };
      });
      return NextResponse.json({
        items,
        openCount: items.filter((i) => i.status === 'open').length,
      });
    }

    const rows = await prisma.alumniHelpRequest.findMany({
      orderBy: [{ createdAt: 'desc' }],
    });

    // Urutkan prioritas: 'open' -> 'code_sent' -> 'resolved', terbaru di atas
    rows.sort((a, b) => {
      const pa = getHelpStatusPriority(a.status);
      const pb = getHelpStatusPriority(b.status);
      if (pa !== pb) return pa - pb;
      return b.createdAt.getTime() - a.createdAt.getTime();
    });

    const matchedIds = Array.from(
      new Set(rows.map((r) => r.matchedAlumniId).filter((id): id is number => typeof id === 'number'))
    );
    const matchedRows =
      matchedIds.length > 0
        ? await prisma.alumniTracer.findMany({
            where: { id: { in: matchedIds } },
            select: {
              id: true,
              fullName: true,
              graduationYear: true,
              phone: true,
              editCode: true,
              status: true,
            },
          })
        : [];
    const matchedMap = new Map(
      matchedRows.map((m) => [
        m.id,
        {
          id: m.id,
          fullName: m.fullName,
          graduationYear: m.graduationYear,
          phone: m.phone,
          editCode: '',
          hasEditCode: Boolean(String(m.editCode || '').trim()),
          status: m.status,
        },
      ])
    );

    const items = rows.map((r) => ({
      id: r.id,
      fullName: r.fullName,
      graduationYear: r.graduationYear,
      phone: r.phone,
      email: r.email,
      requestType: r.requestType,
      message: r.message,
      status: r.status,
      matchedAlumniId: r.matchedAlumniId,
      resolvedBy: r.resolvedBy,
      resolvedAt: r.resolvedAt ? r.resolvedAt.toISOString() : null,
      createdAt: r.createdAt.toISOString(),
      updatedAt: r.updatedAt.toISOString(),
      matchedAlumni: r.matchedAlumniId ? matchedMap.get(r.matchedAlumniId) || null : null,
    }));

    return NextResponse.json({
      items,
      openCount: items.filter((i) => i.status === 'open').length,
    });
  } catch (err) {
    console.error('GET /api/tracer-study/help error:', err);
    return NextResponse.json({ error: 'Gagal memuat permintaan bantuan.' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;

    // Anti-spam honeypot
    if (String(body.website || body.hp || '').trim() !== '') {
      return NextResponse.json({ error: 'Permintaan tidak valid.' }, { status: 400 });
    }

    const ip = getClientIp(req);
    const rl = checkRateLimit(`tracer-help:${ip}`, 5, 60 * 60 * 1000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: 'Terlalu banyak permintaan dari perangkat ini. Silakan coba lagi 1 jam kemudian.' },
        { status: 429 }
      );
    }

    const fullName = String(body.fullName || '').replace(/\s+/g, ' ').trim();
    if (fullName.length < 2 || fullName.length > 120) {
      return NextResponse.json({ error: 'Nama lengkap wajib diisi (2–120 karakter).' }, { status: 400 });
    }

    const maxYear = new Date().getFullYear() + 1;
    const graduationYear = Number(body.graduationYear);
    if (!Number.isInteger(graduationYear) || graduationYear < MIN_GRADUATION_YEAR || graduationYear > maxYear) {
      return NextResponse.json(
        { error: `Tahun lulus wajib diisi (${MIN_GRADUATION_YEAR}–${maxYear}).` },
        { status: 400 }
      );
    }

    const phone = normalizePhone(body.phone);
    const email = String(body.email || '').trim().slice(0, 120);
    if (!phone && !email) {
      return NextResponse.json(
        { error: 'Isi minimal Nomor WhatsApp aktif atau Email agar Admin sekolah dapat membalas Anda.' },
        { status: 400 }
      );
    }

    const requestType = normalizeRequestType(body.requestType);
    const message = String(body.message || '').trim().slice(0, 1000);

    if (isLocalFallbackMode()) {
      const store = readLocalStore();
      const alumniList = store.alumniTracers || [];
      const matched = alumniList.find(
        (a) =>
          a.graduationYear === graduationYear &&
          (a.fullName.trim().toLowerCase() === fullName.toLowerCase() ||
            (phone && a.phone && a.phone === phone))
      );
      const helpList = store.alumniHelpRequests || [];
      const now = new Date().toISOString();
      const record = {
        id: store.nextIds.alumniHelpRequest ?? Math.max(1, ...helpList.map((i) => i.id + 1)),
        fullName,
        graduationYear,
        phone,
        email,
        requestType,
        message,
        status: 'open',
        matchedAlumniId: matched ? matched.id : null,
        resolvedBy: '',
        resolvedAt: null,
        createdAt: now,
        updatedAt: now,
      };
      store.alumniHelpRequests = [record, ...helpList];
      store.nextIds.alumniHelpRequest = record.id + 1;
      writeLocalStore(store);
      return NextResponse.json({ ok: true, id: record.id }, { status: 201 });
    }

    // Coba cocokkan otomatis dengan data AlumniTracer
    const candidates = await prisma.alumniTracer.findMany({
      where: { graduationYear },
      select: { id: true, fullName: true, phone: true },
    });
    const matched = candidates.find(
      (c) =>
        c.fullName.trim().toLowerCase() === fullName.toLowerCase() ||
        (phone && c.phone && c.phone === phone)
    );

    const created = await prisma.alumniHelpRequest.create({
      data: {
        fullName,
        graduationYear,
        phone,
        email,
        requestType,
        message,
        status: 'open',
        matchedAlumniId: matched ? matched.id : null,
      },
    });

    return NextResponse.json({ ok: true, id: created.id }, { status: 201 });
  } catch (err) {
    console.error('POST /api/tracer-study/help error:', err);
    return NextResponse.json({ error: 'Gagal mengirim permintaan bantuan.' }, { status: 500 });
  }
}
