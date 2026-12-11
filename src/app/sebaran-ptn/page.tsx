import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft, GraduationCap } from 'lucide-react';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import PtnStatsClient from '@/components/PtnStatsClient';
import { getMenuTree, getSiteSettings } from '@/lib/data';
import { parsePtnRecords } from '@/lib/ptnStats';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Sebaran Lulusan PTN & Kedinasan — SMA Negeri 1 Gianyar',
  description:
    'Data sebaran lulusan SMA Negeri 1 Gianyar (DOSMAN) yang diterima di Perguruan Tinggi Negeri (SNBP, SNBT, Mandiri) dan Sekolah Kedinasan.',
};

export default async function SebaranPtnPage() {
  const settings = await getSiteSettings();
  const menus = getMenuTree(settings.navMenuJson);
  const records = parsePtnRecords(settings.ptnStatsJson);

  return (
    <div className="min-h-screen flex flex-col bg-[#FBFDFF]">
      <SiteHeader settings={settings} menus={menus} />

      <main className="flex-1 py-8 sm:py-12">
        <div className="max-w-6xl mx-auto px-4">
          <div className="bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-10 shadow-sm space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-brand-blue-dark hover:text-brand-blue transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Kembali ke Beranda</span>
              </Link>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 border border-amber-200 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-amber-800">
                <GraduationCap className="w-3.5 h-3.5" />
                <span>Alumni &amp; PTN</span>
              </span>
            </div>

            <div className="space-y-2 border-b border-slate-200/90 pb-5">
              <h1 className="font-display text-2xl sm:text-4xl font-extrabold text-brand-night tracking-tight">
                Sebaran Lulusan PTN &amp; Kedinasan
              </h1>
              <div className="w-16 h-1 rounded-full bg-gradient-to-r from-brand-blue to-brand-gold" />
              <p className="text-sm text-slate-600 pt-1">
                Rekapitulasi capaian lulusan SMA Negeri 1 Gianyar yang berhasil diterima di Perguruan Tinggi Negeri dan Sekolah Kedinasan melalui jalur SNBP, SNBT, Mandiri, dan Kedinasan.
              </p>
            </div>

            <PtnStatsClient records={records} />
          </div>
        </div>
      </main>

      <SiteFooter settings={settings} />
    </div>
  );
}
