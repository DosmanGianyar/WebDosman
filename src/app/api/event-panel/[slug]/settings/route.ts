import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireEventAdmin } from '@/lib/auth';
import {
  parseContactInfo,
  parseFormSchema,
  parsePaymentConfig,
} from '@/lib/competitionEvents';

export async function GET(
  _req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const auth = await requireEventAdmin(slug);
  if (!auth) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const event = await prisma.competitionEvent.findUnique({
    where: { id: auth.event.id },
  });
  if (!event) {
    return NextResponse.json({ error: 'Kegiatan tidak ditemukan.' }, { status: 404 });
  }

  return NextResponse.json({
    event: {
      id: event.id,
      slug: event.slug,
      name: event.name,
      tagline: event.tagline,
      description: event.description,
      year: event.year,
      bannerUrl: event.bannerUrl,
      logoUrl: event.logoUrl,
      guidebookUrl: event.guidebookUrl,
      isActive: event.isActive,
      registrationOpen: event.registrationOpen,
      registrationStart: event.registrationStart?.toISOString() || '',
      registrationEnd: event.registrationEnd?.toISOString() || '',
      allowMultiBranchPerNisn: event.allowMultiBranchPerNisn,
      requireParticipantPhoto: event.requireParticipantPhoto,
      certificateDownloadEnabled: event.certificateDownloadEnabled,
      formSchema: parseFormSchema(event.formSchemaJson),
      paymentConfig: parsePaymentConfig(event.paymentConfigJson),
      contactInfo: parseContactInfo(event.contactInfoJson),
    },
  });
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const auth = await requireEventAdmin(slug);
  if (!auth) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  try {
    const body = await req.json();
    const data: Record<string, unknown> = {};

    if (typeof body.name === 'string' && body.name.trim().length >= 3) {
      data.name = body.name.trim().slice(0, 191);
    }
    if (typeof body.tagline === 'string') {
      data.tagline = body.tagline.trim().slice(0, 255);
    }
    if (typeof body.description === 'string') {
      data.description = body.description.slice(0, 40000);
    }
    if (body.year !== undefined) {
      const y = Number(body.year);
      if (Number.isInteger(y) && y >= 2020 && y <= 2100) data.year = y;
    }
    if (typeof body.bannerUrl === 'string') {
      data.bannerUrl = body.bannerUrl.trim().slice(0, 500);
    }
    if (typeof body.logoUrl === 'string') {
      data.logoUrl = body.logoUrl.trim().slice(0, 500);
    }
    if (typeof body.guidebookUrl === 'string') {
      data.guidebookUrl = body.guidebookUrl.trim().slice(0, 500);
    }
    if (typeof body.registrationOpen === 'boolean') {
      data.registrationOpen = body.registrationOpen;
    }
    if (body.registrationStart !== undefined) {
      const v = String(body.registrationStart || '').trim();
      data.registrationStart = v ? new Date(v) : null;
    }
    if (body.registrationEnd !== undefined) {
      const v = String(body.registrationEnd || '').trim();
      data.registrationEnd = v ? new Date(v) : null;
    }
    if (typeof body.allowMultiBranchPerNisn === 'boolean') {
      data.allowMultiBranchPerNisn = body.allowMultiBranchPerNisn;
    }
    if (typeof body.requireParticipantPhoto === 'boolean') {
      data.requireParticipantPhoto = body.requireParticipantPhoto;
    }
    if (typeof body.certificateDownloadEnabled === 'boolean') {
      data.certificateDownloadEnabled = body.certificateDownloadEnabled;
    }
    if (Array.isArray(body.formSchema)) {
      const normalized = parseFormSchema(JSON.stringify(body.formSchema));
      data.formSchemaJson = JSON.stringify(normalized);
    }
    if (body.paymentConfig && typeof body.paymentConfig === 'object') {
      const normalized = parsePaymentConfig(JSON.stringify(body.paymentConfig));
      data.paymentConfigJson = JSON.stringify(normalized);
    }
    if (body.contactInfo && typeof body.contactInfo === 'object') {
      const normalized = parseContactInfo(JSON.stringify(body.contactInfo));
      data.contactInfoJson = JSON.stringify(normalized);
    }

    const updated = await prisma.competitionEvent.update({
      where: { id: auth.event.id },
      data,
    });

    return NextResponse.json({
      event: {
        id: updated.id,
        slug: updated.slug,
        name: updated.name,
        tagline: updated.tagline,
        description: updated.description,
        year: updated.year,
        bannerUrl: updated.bannerUrl,
        logoUrl: updated.logoUrl,
        guidebookUrl: updated.guidebookUrl,
        isActive: updated.isActive,
        registrationOpen: updated.registrationOpen,
        registrationStart: updated.registrationStart?.toISOString() || '',
        registrationEnd: updated.registrationEnd?.toISOString() || '',
        allowMultiBranchPerNisn: updated.allowMultiBranchPerNisn,
        requireParticipantPhoto: updated.requireParticipantPhoto,
        certificateDownloadEnabled: updated.certificateDownloadEnabled,
        formSchema: parseFormSchema(updated.formSchemaJson),
        paymentConfig: parsePaymentConfig(updated.paymentConfigJson),
        contactInfo: parseContactInfo(updated.contactInfoJson),
      },
    });
  } catch (err) {
    console.error('Update event settings error:', err);
    return NextResponse.json({ error: 'Gagal menyimpan pengaturan kegiatan.' }, { status: 500 });
  }
}
