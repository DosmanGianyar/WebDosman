import React from 'react';
import type { Metadata } from 'next';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import TracerStudyClient from '@/components/TracerStudyClient';
import { getMenuTree, getSiteSettings } from '@/lib/data';
import {
  MIN_GRADUATION_YEAR,
  buildTracerStats,
  toPublicAlumniDTO,
} from '@/lib/tracerStudy';
import { getVerifiedAlumniForPublic } from '@/lib/tracerStudyServer';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Tracer Study Alumni — SMA Negeri 1 Gianyar (DOSMAN)',
  description:
    'Tracer Study dan Direktori Alumni SMA Negeri 1 Gianyar (DOSMAN). Pendataan jejak lulusan di perguruan tinggi, dunia kerja, dan wirausaha.',
  alternates: { canonical: '/tracer-study' },
};

export default async function TracerStudyPage({
  searchParams,
}: {
  searchParams: Promise<{ tahun?: string; tab?: string; kode?: string }>;
}) {
  const params = await searchParams;
  const [settings, verifiedRows] = await Promise.all([
    getSiteSettings(),
    getVerifiedAlumniForPublic(),
  ]);

  const menus = getMenuTree(settings.navMenuJson);
  const initialStats = buildTracerStats(verifiedRows);
  const initialDirectory = verifiedRows
    .filter((row) => row.showInDirectory)
    .map(toPublicAlumniDTO);

  const rawYear = params.tahun ? Number(params.tahun) : NaN;
  const validYear =
    Number.isInteger(rawYear) &&
    rawYear >= MIN_GRADUATION_YEAR &&
    rawYear <= new Date().getFullYear() + 1
      ? rawYear
      : undefined;

  const initialEditCode = (params.kode || '').trim().toUpperCase();
  const initialTab =
    initialEditCode || params.tab === 'form' || validYear
      ? 'form'
      : params.tab === 'direktori'
        ? 'direktori'
        : 'statistik';

  return (
    <div className="min-h-screen flex flex-col bg-[#FBFDFF]">
      <SiteHeader settings={settings} menus={menus} />

      <main className="flex-1 py-8 sm:py-12">
        <div className="max-w-6xl mx-auto px-4">
          <TracerStudyClient
            initialStats={initialStats}
            initialDirectory={initialDirectory}
            initialTab={initialTab}
            initialFormYear={validYear}
            initialEditCode={initialEditCode}
          />
        </div>
      </main>

      <SiteFooter settings={settings} />
    </div>
  );
}
