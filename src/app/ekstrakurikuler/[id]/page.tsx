import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft } from 'lucide-react';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import StudentOrgChart from '@/components/StudentOrgChart';
import { getMenuTree, getSiteSettings } from '@/lib/data';
import { getExtracurricularById } from '@/lib/extracurriculars';
import { getStaffProfiles, normalizeStaffName } from '@/lib/staff';
import { parseExtraOrg } from '@/lib/studentOrg';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id: rawId } = await params;
  const id = Number(rawId);
  if (!Number.isInteger(id) || id <= 0) {
    return { title: 'Ekstrakurikuler — SMA Negeri 1 Gianyar' };
  }
  const extra = await getExtracurricularById(id);
  if (!extra) {
    return { title: 'Ekstrakurikuler Tidak Ditemukan — SMA Negeri 1 Gianyar' };
  }
  const description =
    (extra.description || '').trim() ||
    `Profil, pembina, struktur kepengurusan, dan anggota ekstrakurikuler ${extra.name} SMA Negeri 1 Gianyar (DOSMAN).`;
  return {
    title: `${extra.name} — Ekstrakurikuler SMA Negeri 1 Gianyar`,
    description,
    alternates: { canonical: `/ekstrakurikuler/${extra.id}` },
    openGraph: {
      type: 'website',
      locale: 'id_ID',
      siteName: 'SMA Negeri 1 Gianyar (DOSMAN)',
      title: `Ekstrakurikuler ${extra.name} — SMA Negeri 1 Gianyar`,
      description,
      images: extra.logoUrl ? [{ url: extra.logoUrl, alt: extra.name }] : undefined,
    },
  };
}

export default async function ExtracurricularOrgPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id: rawId } = await params;
  const id = Number(rawId);
  if (!Number.isInteger(id) || id <= 0) {
    notFound();
  }

  const [settings, extra, allStaff] = await Promise.all([
    getSiteSettings(),
    getExtracurricularById(id),
    getStaffProfiles(),
  ]);

  if (!extra) {
    notFound();
  }

  const staffPhotoMap: Record<string, string> = {};
  for (const s of allStaff) {
    if (s.photoUrl) {
      staffPhotoMap[normalizeStaffName(s.name)] = s.photoUrl;
    }
  }

  const orgData = parseExtraOrg(extra);
  const menus = getMenuTree(settings.navMenuJson);

  return (
    <div className="min-h-screen flex flex-col bg-[#FBFDFF]">
      <SiteHeader settings={settings} menus={menus} />

      <main className="flex-1 py-8 sm:py-10">
        <div className="max-w-6xl mx-auto px-4 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link
              href="/halaman/ekstrakulikuler"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-brand-blue-dark hover:text-brand-blue transition-colors"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Kembali ke Daftar Ekstrakurikuler</span>
            </Link>

            <span className="inline-flex items-center rounded-full bg-brand-blue/10 border border-brand-blue/20 px-3 py-1 text-[11px] font-bold uppercase tracking-wider text-brand-blue-dark">
              Ekstrakurikuler
            </span>
          </div>

          <StudentOrgChart data={orgData} showAdvisors staffPhotoMap={staffPhotoMap} />
        </div>
      </main>

      <SiteFooter settings={settings} />
    </div>
  );
}
