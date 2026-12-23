import React from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import EventPublicPortalClient from '@/components/EventPublicPortalClient';
import { getMenuTree, getSiteSettings } from '@/lib/data';
import { prisma } from '@/lib/prisma';
import { isLocalFallbackMode } from '@/lib/localStore';
import {
  isRegistrationCurrentlyOpen,
  parseContactInfo,
  parseFormSchema,
  parsePaymentConfig,
} from '@/lib/competitionEvents';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  if (isLocalFallbackMode()) return { title: 'Kegiatan DOSMAN' };
  const event = await prisma.competitionEvent.findUnique({
    where: { slug: String(slug || '').trim().toLowerCase() },
    select: { name: true, tagline: true, year: true },
  });
  if (!event) return { title: 'Kegiatan Tidak Ditemukan — SMA Negeri 1 Gianyar' };
  return {
    title: `${event.name} — Pendaftaran Resmi SMA Negeri 1 Gianyar`,
    description:
      event.tagline ||
      `Portal pendaftaran resmi, cek status NISN, dan unduh E-Sertifikat ${event.name} SMA Negeri 1 Gianyar.`,
  };
}

export default async function PublicEventDetailPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ tab?: string; nisn?: string }>;
}) {
  const { slug } = await params;
  const sp = await searchParams;

  if (isLocalFallbackMode()) notFound();

  const [settings, event] = await Promise.all([
    getSiteSettings(),
    prisma.competitionEvent.findUnique({
      where: { slug: String(slug || '').trim().toLowerCase() },
      include: {
        branches: {
          where: { isActive: true },
          orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
          include: {
            _count: {
              select: {
                registrations: { where: { status: { not: 'rejected' } } },
              },
            },
          },
        },
      },
    }),
  ]);

  if (!event || !event.isActive) {
    notFound();
  }

  const menus = getMenuTree(settings.navMenuJson);
  const openState = isRegistrationCurrentlyOpen(event);

  return (
    <div className="min-h-screen flex flex-col bg-[#FBFDFF]">
      <SiteHeader settings={settings} menus={menus} />

      <main className="flex-1 py-8 sm:py-12">
        <EventPublicPortalClient
          event={{
            slug: event.slug,
            name: event.name,
            tagline: event.tagline,
            description: event.description,
            year: event.year,
            bannerUrl: event.bannerUrl,
            logoUrl: event.logoUrl,
            guidebookUrl: event.guidebookUrl,
            registrationOpen: openState.open,
            closedReason: openState.reason,
            registrationStart: event.registrationStart?.toISOString() || '',
            registrationEnd: event.registrationEnd?.toISOString() || '',
            allowMultiBranchPerNisn: event.allowMultiBranchPerNisn,
            requireParticipantPhoto: event.requireParticipantPhoto,
            certificateDownloadEnabled: event.certificateDownloadEnabled,
            formSchema: parseFormSchema(event.formSchemaJson),
            paymentConfig: parsePaymentConfig(event.paymentConfigJson),
            contactInfo: parseContactInfo(event.contactInfoJson),
          }}
          branches={event.branches.map((b) => ({
            id: b.id,
            code: b.code,
            name: b.name,
            level: b.level,
            participantType: b.participantType as 'individu' | 'tim',
            teamMinSize: b.teamMinSize,
            teamMaxSize: b.teamMaxSize,
            quota: b.quota,
            usedCount: b._count.registrations,
            feeAmount: b.feeAmount,
            description: b.description,
          }))}
          initialTab={sp.tab === 'cek' || sp.nisn ? 'cek' : 'daftar'}
          initialNisn={String(sp.nisn || '').replace(/\D+/g, '').slice(0, 10)}
        />
      </main>

      <SiteFooter settings={settings} />
    </div>
  );
}
