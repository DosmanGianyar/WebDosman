import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireEventAdmin } from '@/lib/auth';
import { sanitizeBranchCode } from '@/lib/competitionEvents';

export async function PATCH(
  req: Request,
  context: { params: Promise<{ slug: string; branchId: string }> }
) {
  const { slug, branchId } = await context.params;
  const auth = await requireEventAdmin(slug);
  if (!auth) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const id = Number(branchId);
  if (!Number.isInteger(id) || id < 1) {
    return NextResponse.json({ error: 'ID cabang tidak valid.' }, { status: 400 });
  }

  const existing = await prisma.competitionBranch.findFirst({
    where: { id, eventId: auth.event.id },
  });
  if (!existing) {
    return NextResponse.json({ error: 'Cabang lomba tidak ditemukan.' }, { status: 404 });
  }

  try {
    const body = await req.json();
    const data: Record<string, unknown> = {};

    if (typeof body.name === 'string' && body.name.trim().length >= 2) {
      data.name = body.name.trim().slice(0, 191);
    }
    if (typeof body.code === 'string' && body.code.trim()) {
      const nextCode = sanitizeBranchCode(body.code);
      if (nextCode && nextCode !== existing.code) {
        const dup = await prisma.competitionBranch.findUnique({
          where: { eventId_code: { eventId: auth.event.id, code: nextCode } },
        });
        if (dup) {
          return NextResponse.json({ error: `Kode "${nextCode}" sudah digunakan.` }, { status: 409 });
        }
        data.code = nextCode;
      }
    }
    if (typeof body.level === 'string') {
      data.level = body.level.trim().slice(0, 64) || 'SMP/MTs';
    }
    if (body.participantType === 'individu' || body.participantType === 'tim') {
      data.participantType = body.participantType;
      if (body.participantType === 'individu') {
        data.teamMinSize = 1;
        data.teamMaxSize = 1;
      } else {
        const minS = Math.max(2, Math.min(10, Number(body.teamMinSize) || 2));
        const maxS = Math.max(minS, Math.min(15, Number(body.teamMaxSize) || minS));
        data.teamMinSize = minS;
        data.teamMaxSize = maxS;
      }
    }
    if (body.quota !== undefined) {
      data.quota =
        body.quota === '' || body.quota === null
          ? null
          : Math.max(1, Math.floor(Number(body.quota) || 0)) || null;
    }
    if (body.feeAmount !== undefined) {
      data.feeAmount = Math.max(0, Math.floor(Number(body.feeAmount) || 0));
    }
    if (typeof body.description === 'string') {
      data.description = body.description.trim().slice(0, 1000);
    }
    if (typeof body.isActive === 'boolean') {
      data.isActive = body.isActive;
    }
    if (body.sortOrder !== undefined) {
      data.sortOrder = Math.floor(Number(body.sortOrder) || 0);
    }

    const updated = await prisma.competitionBranch.update({
      where: { id },
      data,
      include: { _count: { select: { registrations: true } } },
    });

    return NextResponse.json({ branch: updated });
  } catch (err) {
    console.error('Update branch error:', err);
    return NextResponse.json({ error: 'Gagal memperbarui cabang lomba.' }, { status: 500 });
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ slug: string; branchId: string }> }
) {
  const { slug, branchId } = await context.params;
  const auth = await requireEventAdmin(slug);
  if (!auth) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const id = Number(branchId);
  if (!Number.isInteger(id) || id < 1) {
    return NextResponse.json({ error: 'ID cabang tidak valid.' }, { status: 400 });
  }

  const existing = await prisma.competitionBranch.findFirst({
    where: { id, eventId: auth.event.id },
    include: { _count: { select: { registrations: true } } },
  });
  if (!existing) {
    return NextResponse.json({ error: 'Cabang lomba tidak ditemukan.' }, { status: 404 });
  }
  if (existing._count.registrations > 0) {
    return NextResponse.json(
      {
        error: `Cabang "${existing.name}" sudah memiliki ${existing._count.registrations} pendaftar. Nonaktifkan cabang ini saja agar data pendaftar tetap aman.`,
      },
      { status: 400 }
    );
  }

  await prisma.competitionBranch.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
