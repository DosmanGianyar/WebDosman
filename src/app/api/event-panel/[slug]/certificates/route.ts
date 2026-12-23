import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireEventAdmin } from '@/lib/auth';
import {
  DEFAULT_CERTIFICATE_LAYOUT,
  parseCertificateLayout,
} from '@/lib/competitionEvents';

export async function GET(
  _req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const auth = await requireEventAdmin(slug);
  if (!auth) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const templates = await prisma.certificateTemplate.findMany({
    where: { eventId: auth.event.id },
    orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }],
  });

  return NextResponse.json({
    templates: templates.map((t) => ({
      id: t.id,
      name: t.name,
      targetType: t.targetType,
      backgroundUrl: t.backgroundUrl,
      pageSize: t.pageSize,
      orientation: t.orientation,
      layout: parseCertificateLayout(t.layoutConfigJson),
      numberPrefix: t.numberPrefix,
      issueDateText: t.issueDateText,
      isDefault: t.isDefault,
    })),
  });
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
    const name = String(body.name || 'Template Sertifikat Baru').trim().slice(0, 191);
    const targetType = ['all', 'peserta', 'juara'].includes(body.targetType)
      ? body.targetType
      : 'all';
    const orientation = body.orientation === 'portrait' ? 'portrait' : 'landscape';
    const backgroundUrl = String(body.backgroundUrl || '').trim().slice(0, 500);
    const numberPrefix = String(body.numberPrefix || auth.event.slug.toUpperCase())
      .trim()
      .slice(0, 80);
    const issueDateText = String(body.issueDateText || '').trim().slice(0, 120);
    const layout = body.layout
      ? parseCertificateLayout(JSON.stringify(body.layout))
      : DEFAULT_CERTIFICATE_LAYOUT;
    const isDefault = Boolean(body.isDefault);

    if (isDefault) {
      await prisma.certificateTemplate.updateMany({
        where: { eventId: auth.event.id },
        data: { isDefault: false },
      });
    }

    const created = await prisma.certificateTemplate.create({
      data: {
        eventId: auth.event.id,
        name,
        targetType,
        backgroundUrl,
        pageSize: 'A4',
        orientation,
        layoutConfigJson: JSON.stringify(layout),
        numberPrefix,
        issueDateText,
        isDefault,
      },
    });

    return NextResponse.json(
      {
        template: {
          id: created.id,
          name: created.name,
          targetType: created.targetType,
          backgroundUrl: created.backgroundUrl,
          pageSize: created.pageSize,
          orientation: created.orientation,
          layout: parseCertificateLayout(created.layoutConfigJson),
          numberPrefix: created.numberPrefix,
          issueDateText: created.issueDateText,
          isDefault: created.isDefault,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    console.error('Create certificate template error:', err);
    return NextResponse.json({ error: 'Gagal membuat template sertifikat.' }, { status: 500 });
  }
}
