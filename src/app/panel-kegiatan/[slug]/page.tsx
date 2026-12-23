import React from 'react';
import { notFound, redirect } from 'next/navigation';
import { prisma } from '@/lib/prisma';
import {
  getAdminSession,
  getDefaultDashboardPath,
  isEventAdmin,
  isSuperAdmin,
  normalizeRole,
} from '@/lib/auth';
import {
  DEFAULT_CERTIFICATE_LAYOUT,
  parseCertificateLayout,
  parseContactInfo,
  parseFormSchema,
  parsePaymentConfig,
} from '@/lib/competitionEvents';
import EventPanelShell from '@/components/event-panel/EventPanelShell';

export const dynamic = 'force-dynamic';

export default async function EventPanelPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const session = await getAdminSession();
  if (!session) {
    redirect('/login');
  }

  const role = normalizeRole(session.role);
  const superAdmin = isSuperAdmin(role);
  const eventAdmin = isEventAdmin(role);

  if (!superAdmin && !eventAdmin) {
    redirect(getDefaultDashboardPath(session));
  }

  const cleanSlug = String(slug || '').trim().toLowerCase();
  const event = await prisma.competitionEvent.findUnique({
    where: { slug: cleanSlug },
    include: {
      branches: {
        orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
        include: { _count: { select: { registrations: true } } },
      },
      certificateTemplates: {
        orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }],
      },
      _count: {
        select: { registrations: true },
      },
    },
  });

  if (!event) {
    if (eventAdmin && session.managedEventSlug) {
      redirect(`/panel-kegiatan/${encodeURIComponent(session.managedEventSlug)}`);
    }
    notFound();
  }

  // Isolasi ketat: admin_kegiatan hanya boleh masuk ke kegiatan miliknya sendiri
  if (eventAdmin) {
    if (!session.managedEventId || session.managedEventId !== event.id) {
      redirect(getDefaultDashboardPath(session));
    }
    if (!event.isActive) {
      redirect('/login');
    }
  }

  const initialEvent = {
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
  };

  const initialBranches = event.branches.map((b) => ({
    id: b.id,
    code: b.code,
    name: b.name,
    level: b.level,
    participantType: b.participantType as 'individu' | 'tim',
    teamMinSize: b.teamMinSize,
    teamMaxSize: b.teamMaxSize,
    quota: b.quota,
    feeAmount: b.feeAmount,
    description: b.description,
    isActive: b.isActive,
    sortOrder: b.sortOrder,
    _count: b._count,
  }));

  // Pastikan setiap kegiatan selalu memiliki 2 template khusus: Peserta & Juara
  let eventTemplates = event.certificateTemplates;
  const hasWinnerTpl = eventTemplates.some((t) => t.targetType === 'juara');
  if (!hasWinnerTpl) {
    const baseTpl = eventTemplates.find((t) => t.isDefault) || eventTemplates[0] || null;
    const baseLayout = parseCertificateLayout(baseTpl?.layoutConfigJson);

    if (baseTpl && baseTpl.targetType === 'all') {
      await prisma.certificateTemplate.update({
        where: { id: baseTpl.id },
        data: {
          targetType: 'peserta',
          name: baseTpl.name.includes('Peserta')
            ? baseTpl.name
            : `Sertifikat Peserta ${event.name}`,
        },
      });
    }

    await prisma.certificateTemplate.create({
      data: {
        eventId: event.id,
        name: `Piagam Juara ${event.name}`,
        targetType: 'juara',
        pageSize: 'A4',
        orientation: baseTpl?.orientation || 'landscape',
        numberPrefix: baseTpl?.numberPrefix || event.slug.toUpperCase().slice(0, 12),
        issueDateText: baseTpl?.issueDateText || '',
        isDefault: false,
        layoutConfigJson: JSON.stringify({
          ...DEFAULT_CERTIFICATE_LAYOUT,
          ...baseLayout,
          meta: {
            ...baseLayout.meta,
            titleText: 'PIAGAM PENGHARGAAN',
            themeAccent: 'crimson_gold',
          },
        }),
      },
    });

    eventTemplates = await prisma.certificateTemplate.findMany({
      where: { eventId: event.id },
      orderBy: [{ isDefault: 'desc' }, { createdAt: 'desc' }],
    });
  }

  const initialTemplates = eventTemplates.map((t) => ({
    id: t.id,
    name: t.name,
    targetType: t.targetType as 'all' | 'peserta' | 'juara',
    backgroundUrl: t.backgroundUrl,
    pageSize: t.pageSize,
    orientation: t.orientation as 'landscape' | 'portrait',
    layout: parseCertificateLayout(t.layoutConfigJson),
    numberPrefix: t.numberPrefix,
    issueDateText: t.issueDateText,
    isDefault: t.isDefault,
  }));

  return (
    <EventPanelShell
      adminName={session.name || session.username}
      adminUsername={session.username}
      isSupervisorMode={superAdmin}
      initialEvent={initialEvent}
      initialBranches={initialBranches}
      initialTemplates={initialTemplates}
      initialRegistrationCount={event._count.registrations}
    />
  );
}
