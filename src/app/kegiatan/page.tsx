import React from 'react';
import Link from 'next/link';
import type { Metadata } from 'next';
import { Trophy, ArrowRight, Calendar, Users, Layers } from 'lucide-react';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import { getMenuTree, getSiteSettings } from '@/lib/data';
import { prisma } from '@/lib/prisma';
import { isLocalFallbackMode } from '@/lib/localStore';
import { isRegistrationCurrentlyOpen } from '@/lib/competitionEvents';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Kegiatan & Lomba — SMA Negeri 1 Gianyar (DOSMAN)',
  description:
    'Portal resmi pendaftaran perlombaan dan kegiatan SMA Negeri 1 Gianyar (MACDOS dan kegiatan lainnya).',
};

export default async function PublicEventsDirectoryPage() {
  const settings = await getSiteSettings();
  const menus = getMenuTree(settings.navMenuJson);

  const events = isLocalFallbackMode()
    ? []
    : await prisma.competitionEvent.findMany({
        where: { isActive: true },
        orderBy: [{ year: 'desc' }, { createdAt: 'desc' }],
        include: {
          _count: {
            select: { branches: true, registrations: true },
          },
        },
      });

  return (
    <div className="min-h-screen flex flex-col bg-[#FBFDFF]">
      <SiteHeader settings={settings} menus={menus} />

      <main className="flex-1 py-10 sm:py-14">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 space-y-8">
          <div className="rounded-3xl bg-gradient-to-br from-brand-night via-brand-deep to-brand-blue-dark text-white p-8 sm:p-10 shadow-lg">
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-brand-gold-light mb-2">
              <Trophy className="w-4 h-4" /> Portal Kegiatan &amp; Lomba Resmi DOSMAN
            </div>
            <h1 className="font-display text-2xl sm:text-4xl font-bold">
              Pendaftaran Kegiatan &amp; Perlombaan
            </h1>
            <p className="text-sm sm:text-base text-slate-200 mt-2 max-w-2xl">
              Pilih kegiatan atau perlombaan resmi SMA Negeri 1 Gianyar untuk melakukan pendaftaran
              peserta berbasis NISN, memeriksa status verifikasi, mengunduh bukti pendaftaran, atau
              mengunduh E-Sertifikat.
            </p>
          </div>

          {events.length === 0 ? (
            <div className="rounded-2xl bg-white border border-slate-200 p-12 text-center space-y-2">
              <Trophy className="w-10 h-10 text-slate-300 mx-auto" />
              <p className="font-bold text-slate-700">
                Belum ada kegiatan / perlombaan yang sedang dibuka saat ini.
              </p>
              <p className="text-sm text-slate-500">
                Pantau pengumuman resmi pada halaman berita SMA Negeri 1 Gianyar.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {events.map((ev) => {
                const status = isRegistrationCurrentlyOpen(ev);
                return (
                  <Link
                    key={ev.id}
                    href={`/kegiatan/${ev.slug}`}
                    className="group rounded-2xl bg-white border border-slate-200 overflow-hidden shadow-sm hover:shadow-md hover:border-brand-blue/50 transition flex flex-col justify-between"
                  >
                    <div>
                      <div className="h-44 bg-gradient-to-br from-brand-night to-brand-blue-dark relative overflow-hidden">
                        {ev.bannerUrl ? (
                          <img
                            src={ev.bannerUrl}
                            alt={ev.name}
                            className="w-full h-full object-cover group-hover:scale-105 transition duration-500"
                          />
                        ) : (
                          <div className="w-full h-full flex items-center justify-center">
                            <Trophy className="w-14 h-14 text-brand-gold-light/60" />
                          </div>
                        )}
                        <span
                          className={`absolute top-3 right-3 px-2.5 py-1 rounded-full text-[11px] font-bold shadow ${
                            status.open
                              ? 'bg-emerald-500 text-white'
                              : 'bg-slate-900/80 text-slate-200'
                          }`}
                        >
                          {status.open ? 'Pendaftaran Dibuka' : 'Ditutup / Cek Status'}
                        </span>
                      </div>
                      <div className="p-5 space-y-2">
                        <div className="flex items-center gap-2 text-xs text-slate-500 font-semibold">
                          <Calendar className="w-3.5 h-3.5 text-brand-blue" /> Tahun {ev.year}
                        </div>
                        <h2 className="text-lg font-bold text-slate-900 group-hover:text-brand-blue transition">
                          {ev.name}
                        </h2>
                        {ev.tagline && (
                          <p className="text-xs text-slate-600 line-clamp-2">{ev.tagline}</p>
                        )}
                      </div>
                    </div>
                    <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-slate-600">
                      <div className="flex items-center gap-3">
                        <span className="inline-flex items-center gap-1">
                          <Layers className="w-3.5 h-3.5 text-brand-blue" /> {ev._count.branches}{' '}
                          Cabang
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Users className="w-3.5 h-3.5 text-brand-blue" />{' '}
                          {ev._count.registrations} Peserta
                        </span>
                      </div>
                      <span className="inline-flex items-center gap-1 text-brand-blue">
                        Buka <ArrowRight className="w-3.5 h-3.5" />
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </main>

      <SiteFooter settings={settings} />
    </div>
  );
}
