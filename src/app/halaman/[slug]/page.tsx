import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import OrgStructureChart from '@/components/OrgStructureChart';
import StaffDirectoryClient from '@/components/StaffDirectoryClient';
import ExtracurricularDirectoryClient from '@/components/ExtracurricularDirectoryClient';
import StudentOrgChart from '@/components/StudentOrgChart';
import PembinaOsisChart from '@/components/PembinaOsisChart';
import ArticleHtmlContent from '@/components/ArticleHtmlContent';
import { getMenuTree, getPageBySlug, getSiteSettings } from '@/lib/data';
import { parseOrgStructure } from '@/lib/orgStructure';
import { getStaffProfiles, normalizeStaffName } from '@/lib/staff';
import { getExtracurriculars } from '@/lib/extracurriculars';
import { parseStudentOrg } from '@/lib/studentOrg';

export const dynamic = 'force-dynamic';

const NON_NAVIGABLE_PARENT_SLUGS = new Set([
  'profil',
  'kurikulum',
  'kesiswaan',
  'sarpras',
  'humas',
]);

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  if (NON_NAVIGABLE_PARENT_SLUGS.has(slug)) {
    return { title: 'Halaman Tidak Ditemukan — SMA Negeri 1 Gianyar' };
  }
  const page = await getPageBySlug(slug);
  const isStaffSlug =
    slug === 'profil-guru' || slug === 'profil-pegawai' || slug === 'profil-guru-pegawai';
  const titleText = isStaffSlug
    ? 'Profil Guru & Pegawai'
    : page?.title ||
      slug
        .split('-')
        .map((w) => (w ? w[0].toUpperCase() + w.slice(1) : ''))
        .join(' ');
  const plainText = (page?.content || '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  const description =
    plainText.length > 20
      ? plainText.slice(0, 155) + (plainText.length > 155 ? '…' : '')
      : `Informasi resmi ${titleText} SMA Negeri 1 Gianyar (DOSMAN) — Widya Wahana Bhakti.`;

  return {
    title: `${titleText} — SMA Negeri 1 Gianyar (DOSMAN)`,
    description,
    alternates: { canonical: `/halaman/${slug}` },
    openGraph: {
      type: 'website',
      locale: 'id_ID',
      siteName: 'SMA Negeri 1 Gianyar (DOSMAN)',
      title: `${titleText} — SMA Negeri 1 Gianyar`,
      description,
    },
  };
}

export default async function StaticPageView({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  if (slug === 'tracer-study') {
    redirect('/tracer-study');
  }
  if (NON_NAVIGABLE_PARENT_SLUGS.has(slug)) {
    notFound();
  }

  const [settings, page] = await Promise.all([getSiteSettings(), getPageBySlug(slug)]);

  const SPECIAL_SLUGS = new Set([
    'struktur-organisasi',
    'profil-guru',
    'profil-pegawai',
    'profil-guru-pegawai',
    'ekstrakulikuler',
    'ekstrakurikuler',
    'pembina-osis',
    'pengurus-osis',
    'pengurus-mpk',
  ]);

  if (!page && !SPECIAL_SLUGS.has(slug)) {
    notFound();
  }

  if (slug === 'ekstrakulikuler' || slug === 'ekstrakurikuler') {
    const items = await getExtracurriculars({ activeOnly: true });
    const menus = getMenuTree(settings.navMenuJson);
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
                <span className="inline-flex items-center rounded-full bg-brand-blue/10 border border-brand-blue/20 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-brand-blue-dark">
                  Kurikulum &amp; Kesiswaan
                </span>
              </div>
              <ExtracurricularDirectoryClient items={items} />
            </div>
          </div>
        </main>
        <SiteFooter settings={settings} />
      </div>
    );
  }

  if (slug === 'pembina-osis') {
    const orgData = parseStudentOrg(settings.osisStructureJson, 'osis');
    const allStaff = await getStaffProfiles();
    const staffPhotoMap: Record<string, string> = {};
    for (const t of allStaff) {
      if (t.photoUrl) {
        staffPhotoMap[normalizeStaffName(t.name)] = t.photoUrl;
      }
    }
    const menus = getMenuTree(settings.navMenuJson);

    return (
      <div className="min-h-screen flex flex-col bg-[#FBFDFF]">
        <SiteHeader settings={settings} menus={menus} />
        <main className="flex-1 py-8 sm:py-10">
          <div className="max-w-6xl mx-auto px-4 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-blue-dark hover:text-brand-blue transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Kembali ke Beranda</span>
              </Link>
              <span className="inline-flex items-center rounded-full bg-brand-blue/10 border border-brand-blue/20 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-brand-blue-dark">
                Kesiswaan
              </span>
            </div>
            <PembinaOsisChart data={orgData} staffPhotoMap={staffPhotoMap} />
          </div>
        </main>
        <SiteFooter settings={settings} />
      </div>
    );
  }

  if (slug === 'pengurus-osis' || slug === 'pengurus-mpk') {
    const orgType = slug === 'pengurus-mpk' ? 'mpk' : 'osis';
    const rawJson = orgType === 'mpk' ? settings.mpkStructureJson : settings.osisStructureJson;
    const orgData = parseStudentOrg(rawJson, orgType);
    const menus = getMenuTree(settings.navMenuJson);

    return (
      <div className="min-h-screen flex flex-col bg-[#FBFDFF]">
        <SiteHeader settings={settings} menus={menus} />
        <main className="flex-1 py-8 sm:py-10">
          <div className="max-w-6xl mx-auto px-4 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-blue-dark hover:text-brand-blue transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Kembali ke Beranda</span>
              </Link>
              <span className="inline-flex items-center rounded-full bg-brand-blue/10 border border-brand-blue/20 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-brand-blue-dark">
                Kesiswaan
              </span>
            </div>
            <StudentOrgChart data={orgData} />
          </div>
        </main>
        <SiteFooter settings={settings} />
      </div>
    );
  }

  if (slug === 'profil-guru' || slug === 'profil-pegawai' || slug === 'profil-guru-pegawai') {
    const items = await getStaffProfiles();
    const menus = getMenuTree(settings.navMenuJson);
    const title = 'Profil Guru & Pegawai';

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

                <span className="inline-flex items-center rounded-full bg-brand-blue/10 border border-brand-blue/20 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-brand-blue-dark">
                  Profil
                </span>
              </div>

              <StaffDirectoryClient category="all" title={title} items={items} />
            </div>
          </div>
        </main>

        <SiteFooter settings={settings} />
      </div>
    );
  }

  if (slug === 'struktur-organisasi') {
    const orgData = parseOrgStructure(settings.orgStructureJson);
    return (
      <div className="min-h-screen flex flex-col bg-white">
        <SiteHeader settings={settings} menus={getMenuTree(settings.navMenuJson)} />

        <main className="flex-1 bg-[#f8fafc] py-8 sm:py-10">
          <div className="max-w-7xl mx-auto px-4 space-y-5">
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

  const menus = getMenuTree(settings.navMenuJson);
  const parentGroup = menus.find((m) =>
    m.children.some((c) => c.href === `/halaman/${slug}`)
  );

  // Hapus tag <style> liar bawaan migrasi WP agar tidak memengaruhi layout global, tanpa mengubah isi teks
  const cleanedHtml = (page!.content || '').replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, '');

  return (
    <div className="min-h-screen flex flex-col bg-[#FBFDFF]">
      <SiteHeader settings={settings} menus={menus} />

      <main className="flex-1 py-8 sm:py-12">
        <div className="max-w-5xl mx-auto px-4">
          <div className="bg-white rounded-3xl border border-slate-200/90 p-6 sm:p-10 shadow-sm space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <Link
                href="/"
                className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-brand-blue-dark hover:text-brand-blue transition-colors"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Kembali ke Beranda</span>
              </Link>

              {parentGroup && (
                <span className="inline-flex items-center rounded-full bg-brand-blue/10 border border-brand-blue/20 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-brand-blue-dark">
                  {parentGroup.label}
                </span>
              )}
            </div>

            <div className="space-y-3 border-b border-slate-200/90 pb-5">
              <h1 className="font-display text-2xl sm:text-4xl font-extrabold text-brand-night tracking-tight">
                {page!.title}
              </h1>
              <div className="w-16 h-1 rounded-full bg-gradient-to-r from-brand-blue to-brand-gold" />
            </div>

            <ArticleHtmlContent
              html={cleanedHtml}
              className="wp-content dosman-page-content"
            />
          </div>
        </div>
      </main>

      <SiteFooter settings={settings} />
    </div>
  );
}
