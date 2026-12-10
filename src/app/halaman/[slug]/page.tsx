import React from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import OrgStructureChart from '@/components/OrgStructureChart';
import { getMenuTree, getPageBySlug, getSiteSettings } from '@/lib/data';
import { parseOrgStructure } from '@/lib/orgStructure';

export const dynamic = 'force-dynamic';

const NON_NAVIGABLE_PARENT_SLUGS = new Set([
  'profil',
  'kurikulum',
  'kesiswaan',
  'sarpras',
  'humas',
]);

export default async function StaticPageView({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  if (NON_NAVIGABLE_PARENT_SLUGS.has(slug)) {
    notFound();
  }

  const [settings, page] = await Promise.all([getSiteSettings(), getPageBySlug(slug)]);

  if (!page && slug !== 'struktur-organisasi') {
    notFound();
  }

  if (slug === 'struktur-organisasi') {
    const orgData = parseOrgStructure(settings.orgStructureJson);
    return (
      <div className="min-h-screen flex flex-col bg-white">
        <SiteHeader settings={settings} menus={getMenuTree()} />

        <main className="flex-1 bg-[#f8fafc] py-8 sm:py-10">
          <div className="max-w-6xl mx-auto px-4 space-y-5">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-blue-dark hover:text-brand-blue transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Kembali ke Beranda</span>
            </Link>

            <OrgStructureChart data={orgData} />
          </div>
        </main>

        <SiteFooter settings={settings} />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <SiteHeader settings={settings} menus={getMenuTree()} />

      <main className="flex-1 bg-[#f8fafc] py-10">
        <div className="max-w-5xl mx-auto px-4">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-10 shadow-sm space-y-6">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#058fd3] hover:text-[#16163f]"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Kembali ke Beranda</span>
            </Link>

            <h1 className="text-2xl sm:text-4xl font-bold text-[#16163f] border-b border-slate-200 pb-4">
              {page!.title}
            </h1>

            <div
              className="wp-content"
              dangerouslySetInnerHTML={{ __html: page!.content }}
            />
          </div>
        </div>
      </main>

      <SiteFooter settings={settings} />
    </div>
  );
}
