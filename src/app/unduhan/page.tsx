import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ArrowLeft, FileDown } from 'lucide-react';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import DownloadsClient from '@/components/DownloadsClient';
import { getMenuTree, getSiteSettings } from '@/lib/data';
import { parseDownloadDocs } from '@/lib/downloads';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Pusat Unduhan Dokumen & Info SPMB — SMA Negeri 1 Gianyar',
  description:
    'Unduh brosur SPMB/PPDB, kalender akademik, surat edaran resmi, dan dokumen sekolah SMA Negeri 1 Gianyar (DOSMAN).',
};

export default async function UnduhanPage() {
  const settings = await getSiteSettings();
  const menus = getMenuTree(settings.navMenuJson);
  const docs = parseDownloadDocs(settings.downloadsJson);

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
              <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-blue/10 border border-brand-blue/20 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-brand-blue-dark">
                <FileDown className="w-3.5 h-3.5" />
                <span>Dokumen Resmi Sekolah</span>
              </span>
            </div>

            <div className="space-y-2 border-b border-slate-200/90 pb-5">
              <h1 className="font-display text-2xl sm:text-4xl font-extrabold text-brand-night tracking-tight">
                Pusat Unduhan &amp; Info SPMB
              </h1>
              <div className="w-16 h-1 rounded-full bg-gradient-to-r from-brand-blue to-brand-gold" />
              <p className="text-sm text-slate-600 pt-1">
                Kumpulan dokumen resmi, brosur SPMB/PPDB, kalender akademik, jadwal, dan surat edaran SMA Negeri 1 Gianyar.
              </p>
            </div>

            <DownloadsClient items={docs} />
          </div>
        </div>
      </main>

      <SiteFooter settings={settings} />
    </div>
  );
}
