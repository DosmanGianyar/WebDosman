import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireEventAdmin } from '@/lib/auth';
import { parseCertificateLayout } from '@/lib/competitionEvents';

export async function PATCH(
  req: Request,
  context: { params: Promise<{ slug: string; tplId: string }> }
) {
  const { slug, tplId } = await context.params;
  const auth = await requireEventAdmin(slug);
  if (!auth) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const id = Number(tplId);
  if (!Number.isInteger(id) || id < 1) {
    return NextResponse.json({ error: 'ID template tidak valid.' }, { status: 400 });
  }

  const existing = await prisma.certificateTemplate.findFirst({
    where: { id, eventId: auth.event.id },
  });
  if (!existing) {
    return NextResponse.json({ error: 'Template tidak ditemukan.' }, { status: 404 });
  }

  try {
    const body = await req.json();
    const data: Record<string, unknown> = {};
    if (typeof body.name === 'string' && body.name.trim()) {
      data.name = body.name.trim().slice(0, 191);
    }
    if (['all', 'peserta', 'juara'].includes(body.targetType)) {
      data.targetType = body.targetType;
    }
    if (typeof body.backgroundUrl === 'string') {
      data.backgroundUrl = body.backgroundUrl.trim().slice(0, 500);
    }
    if (body.orientation === 'portrait' || body.orientation === 'landscape') {
      data.orientation = body.orientation;
    }
    if (typeof body.numberPrefix === 'string') {
      data.numberPrefix = body.numberPrefix.trim().slice(0, 80);
    }
    if (typeof body.issueDateText === 'string') {
      data.issueDateText = body.issueDateText.trim().slice(0, 120);
    }
    if (body.layout && typeof body.layout === 'object') {
      data.layoutConfigJson = JSON.stringify(parseCertificateLayout(JSON.stringify(body.layout)));
    }
    if (body.isDefault === true) {
      await prisma.certificateTemplate.updateMany({
        where: { eventId: auth.event.id, id: { not: id } },
        data: { isDefault: false },
      });
      data.isDefault = true;
    }

    const updated = await prisma.certificateTemplate.update({
      where: { id },
      data,
    });

    return NextResponse.json({
      template: {
        id: updated.id,
        name: updated.name,
        targetType: updated.targetType,
        backgroundUrl: updated.backgroundUrl,
        pageSize: updated.pageSize,
        orientation: updated.orientation,
        layout: parseCertificateLayout(updated.layoutConfigJson),
        numberPrefix: updated.numberPrefix,
        issueDateText: updated.issueDateText,
        isDefault: updated.isDefault,
      },
    });
  } catch (err) {
    console.error('Update certificate template error:', err);
    return NextResponse.json({ error: 'Gagal menyimpan template sertifikat.' }, { status: 500 });
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ slug: string; tplId: string }> }
) {
  const { slug, tplId } = await context.params;
  const auth = await requireEventAdmin(slug);
  if (!auth) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const id = Number(tplId);
  if (!Number.isInteger(id) || id < 1) {
    return NextResponse.json({ error: 'ID template tidak valid.' }, { status: 400 });
  }

  const existing = await prisma.certificateTemplate.findFirst({
    where: { id, eventId: auth.event.id },
  });
  if (!existing) {
    return NextResponse.json({ error: 'Template tidak ditemukan.' }, { status: 404 });
  }

  await prisma.certificateTemplate.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
