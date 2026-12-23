import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireEventAdmin } from '@/lib/auth';
import { sanitizeBranchCode } from '@/lib/competitionEvents';

export async function GET(
  _req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const auth = await requireEventAdmin(slug);
  if (!auth) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const branches = await prisma.competitionBranch.findMany({
    where: { eventId: auth.event.id },
    orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
    include: {
      _count: { select: { registrations: true } },
    },
  });

  return NextResponse.json({ branches });
}

export async function POST(
  req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const auth = await requireEventAdmin(slug);
  if (!auth) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  try {
    const body = await req.json();
    const name = String(body.name || '').trim().slice(0, 191);
    const code = sanitizeBranchCode(String(body.code || name.slice(0, 5)));
    const level = String(body.level || 'SMP/MTs').trim().slice(0, 64);
    const participantType = body.participantType === 'tim' ? 'tim' : 'individu';
    const teamMinSize =
      participantType === 'tim' ? Math.max(2, Math.min(10, Number(body.teamMinSize) || 2)) : 1;
    const teamMaxSize =
      participantType === 'tim'
        ? Math.max(teamMinSize, Math.min(15, Number(body.teamMaxSize) || teamMinSize))
        : 1;
    const quota =
      body.quota === '' || body.quota === null || body.quota === undefined
        ? null
        : Math.max(1, Math.floor(Number(body.quota) || 0)) || null;
    const feeAmount = Math.max(0, Math.floor(Number(body.feeAmount) || 0));
    const description = String(body.description || '').trim().slice(0, 1000);
    const sortOrder = Math.floor(Number(body.sortOrder) || 0);

    if (!name || name.length < 2) {
      return NextResponse.json({ error: 'Nama cabang lomba wajib diisi.' }, { status: 400 });
    }
    if (!code) {
      return NextResponse.json({ error: 'Kode cabang lomba wajib diisi (mis. MAT, KIM).' }, { status: 400 });
    }

    const dup = await prisma.competitionBranch.findUnique({
      where: { eventId_code: { eventId: auth.event.id, code } },
    });
    if (dup) {
      return NextResponse.json(
        { error: `Kode cabang "${code}" sudah ada pada kegiatan ini.` },
        { status: 409 }
      );
    }

    const created = await prisma.competitionBranch.create({
      data: {
        eventId: auth.event.id,
        code,
        name,
        level,
        participantType,
        teamMinSize,
        teamMaxSize,
        quota,
        feeAmount,
        description,
        isActive: body.isActive !== false,
        sortOrder,
      },
      include: { _count: { select: { registrations: true } } },
    });

    return NextResponse.json({ branch: created }, { status: 201 });
  } catch (err) {
    console.error('Create branch error:', err);
    return NextResponse.json({ error: 'Gagal menambahkan cabang lomba.' }, { status: 500 });
  }
}
