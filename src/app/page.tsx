import React from 'react';
import Link from 'next/link';
import { Calendar, ArrowRight, Newspaper, Quote, Trophy, Award, Users, Sparkles, MapPin } from 'lucide-react';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import HeroBanner from '@/components/HeroBanner';
import {
  AppsCarousel,
  GallerySection,
  MaliniPopupModal,
  MarsAudioPlayer,
} from '@/components/HomeClientSections';
import { getHomeData } from '@/lib/data';
import { formatEventDateRange } from '@/lib/eventDate';
import { formatAgendaDateBadge, getUpcomingAgendas } from '@/lib/agendas';
import { DEFAULT_POST_COVER_IMAGE } from '@/lib/postDefaults';
import { getPostOrgBadgeMeta } from '@/lib/postOrgStyle';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const { settings, posts, achievementPosts, galleries, apps, schoolFacts, menus } =
    await getHomeData();
  const upcomingAgendas = getUpcomingAgendas(settings.agendasJson, 4);

  const cleanVisi = (
    settings.visiText ||
    'Insan Cerdas, Sarat Prestasi, Berkarakter, Berbudaya, Peduli Lingkungan, dan Berwawasan Global'
  ).replace(/^[“"'\s]+|[”"'\s]+$/g, '');

  const cleanKepsekMessage = (
    settings.kepsekMessage ||
    'SMA Negeri 1 Gianyar merupakan satuan pendidikan berkualitas di Bali. Tiap tahun selalu diminati oleh ribuan peserta didik.'
  ).replace(/^[“"'\s]+|[”"'\s]+$/g, '');

  const marsAudioSrc =
    settings.kepsekAudio === '/uploads/2022/09/MARS-SMA-NEGERI-1-GIANYAR-fix.mp3'
      ? '/audio/mars-sman1-gianyar.mp3'
      : settings.kepsekAudio;

  return (
    <div className="min-h-screen flex flex-col bg-white overflow-x-clip">
      {/* Section 1: Topbar + Navbar */}
      <SiteHeader settings={settings} menus={menus} />

      <main className="flex-1">
        {/* Section 2: Hero Banner Utama Full-Viewport (CSS Murni) */}
        <HeroBanner settings={settings} />
        <div id="konten" style={{ scrollMarginTop: 'var(--site-header-h)' }} />

        {/* Pita Fakta Singkat Sekolah (Otomatis dari Database) */}
        <section
          aria-label="Fakta Singkat Sekolah"
          className="relative bg-white border-b border-slate-200/80"
        >
          <div className="max-w-7xl mx-auto px-4 py-4 sm:py-5">
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4">
              <div className="flex items-center gap-3 rounded-2xl bg-slate-50/80 border border-slate-200/70 px-3.5 py-2.5">
                <div className="w-9 h-9 rounded-xl bg-brand-night text-brand-gold-light flex items-center justify-center shrink-0 font-display font-bold text-xs">
                  1963
                </div>
                <div className="min-w-0">
                  <div className="text-sm sm:text-base font-extrabold text-brand-night leading-tight">
                    Berdiri 1963
                  </div>
                  <div className="text-[11px] text-slate-500 truncate">60+ Tahun Mengabdi</div>
                </div>
              </div>

              <div className="flex items-center gap-3 rounded-2xl bg-amber-50/60 border border-amber-200/70 px-3.5 py-2.5">
                <div className="w-9 h-9 rounded-xl bg-brand-gold/20 text-brand-gold-dark flex items-center justify-center shrink-0">
                  <Award className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm sm:text-base font-extrabold text-brand-night leading-tight">
                    Akreditasi A
                  </div>
                  <div className="text-[11px] text-slate-500 truncate">Unggul (BAN-S/M)</div>
                </div>
              </div>

              <Link
                href="/halaman/profil-guru"
                className="group flex items-center gap-3 rounded-2xl bg-slate-50/80 hover:bg-sky-50/70 border border-slate-200/70 hover:border-brand-blue/30 px-3.5 py-2.5 transition-colors"
              >
                <div className="w-9 h-9 rounded-xl bg-brand-blue/10 text-brand-blue-dark flex items-center justify-center shrink-0">
                  <Users className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm sm:text-base font-extrabold text-brand-night group-hover:text-brand-blue-dark leading-tight">
                    {schoolFacts.staffCount} Pendidik
                  </div>
                  <div className="text-[11px] text-slate-500 truncate">Guru &amp; Pegawai</div>
                </div>
              </Link>

              <Link
                href="/halaman/ekstrakulikuler"
                className="group flex items-center gap-3 rounded-2xl bg-slate-50/80 hover:bg-sky-50/70 border border-slate-200/70 hover:border-brand-blue/30 px-3.5 py-2.5 transition-colors"
              >
                <div className="w-9 h-9 rounded-xl bg-cyan-500/10 text-cyan-700 flex items-center justify-center shrink-0">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm sm:text-base font-extrabold text-brand-night group-hover:text-brand-blue-dark leading-tight">
                    {schoolFacts.extraCount} Ekstra
                  </div>
                  <div className="text-[11px] text-slate-500 truncate">Minat &amp; Bakat Aktif</div>
                </div>
              </Link>

              <Link
                href="/berita?kategori=Prestasi"
                className="group col-span-2 sm:col-span-1 flex items-center gap-3 rounded-2xl bg-slate-50/80 hover:bg-amber-50/70 border border-slate-200/70 hover:border-amber-300/60 px-3.5 py-2.5 transition-colors"
              >
                <div className="w-9 h-9 rounded-xl bg-amber-500/15 text-amber-700 flex items-center justify-center shrink-0">
                  <Trophy className="w-5 h-5" />
                </div>
                <div className="min-w-0">
                  <div className="text-sm sm:text-base font-extrabold text-brand-night group-hover:text-amber-800 leading-tight">
                    {schoolFacts.achievementCount}+ Prestasi
                  </div>
                  <div className="text-[11px] text-slate-500 truncate">Terverifikasi SIMAK</div>
                </div>
              </Link>
            </div>
          </div>
        </section>

        {/* Agenda Kegiatan Mendatang (Hanya tampil jika ada agenda mendatang) */}
        {upcomingAgendas.length > 0 && (
          <section
            aria-label="Agenda Kegiatan Sekolah"
            className="bg-[#F8FBFF] border-b border-slate-200/75 py-8 sm:py-10"
          >
            <div className="max-w-7xl mx-auto px-4 space-y-5">
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.16em] text-brand-blue-dark">
                    <Calendar className="w-3.5 h-3.5 text-brand-gold-dark" />
                    <span>Kalender Kegiatan</span>
                  </span>
                  <h2 className="font-display text-xl sm:text-2xl font-extrabold text-brand-night mt-0.5">
                    Agenda Terdekat SMA Negeri 1 Gianyar
                  </h2>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {upcomingAgendas.map((agenda, idx) => {
                  const badge = formatAgendaDateBadge(agenda.date);
                  return (
                    <div
                      key={agenda.id}
                      className={`rounded-2xl bg-white border border-slate-200/90 p-4 shadow-xs items-start gap-3.5 ${
                        idx >= 3 ? 'hidden sm:flex' : 'flex'
                      }`}
                    >
                      <div className="w-12 rounded-xl bg-gradient-to-b from-brand-blue-dark to-brand-night text-white text-center py-1.5 shrink-0 shadow-xs">
                        <div className="text-[10px] font-bold uppercase tracking-wider text-brand-gold-light">
                          {badge.month}
                        </div>
                        <div className="text-lg font-extrabold leading-tight">{badge.day}</div>
                      </div>
                      <div className="min-w-0 flex-1 space-y-1">
                        {agenda.category && (
                          <span className="inline-block text-[10px] font-bold uppercase tracking-wider text-brand-blue-dark bg-brand-blue/10 px-2 py-0.5 rounded-full">
                            {agenda.category}
                          </span>
                        )}
                        <h3 className="text-sm font-bold text-brand-night leading-snug line-clamp-2">
                          {agenda.title}
                        </h3>
                        {agenda.location && (
                          <p className="text-[11px] text-slate-500 flex items-center gap-1 truncate">
                            <MapPin className="w-3 h-3 text-brand-gold-dark shrink-0" />
                            <span className="truncate">{agenda.location}</span>
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </section>
        )}

        {/* Section 3: Aplikasi Pendukung Pembelajaran (12 Slides) */}
        <AppsCarousel apps={apps} />

        {/* Section 4 & 5: Visi Sekolah (Plakat Royal Navy & Gold) */}
        <section className="relative isolate overflow-hidden py-14 sm:py-16 bg-gradient-to-br from-brand-night via-brand-deep to-brand-blue-dark text-white">
          <div
            aria-hidden="true"
            className="absolute inset-0 -z-10 pointer-events-none bg-patra opacity-60"
            style={{
              maskImage: 'radial-gradient(ellipse at center, black 35%, transparent 82%)',
              WebkitMaskImage: 'radial-gradient(ellipse at center, black 35%, transparent 82%)',
            }}
          />
          <div
            aria-hidden="true"
            className="absolute -z-10 pointer-events-none top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[38rem] h-[14rem] rounded-full bg-brand-gold/10 blur-3xl"
          />
          <div
            aria-hidden="true"
            className="absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-brand-gold/55 to-transparent"
          />
          <div
            aria-hidden="true"
            className="absolute inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-brand-gold/55 to-transparent"
          />

          <div className="max-w-4xl mx-auto px-4 text-center space-y-5">
            <div className="inline-flex flex-wrap items-center justify-center gap-2.5 bg-white/10 backdrop-blur-md border border-white/15 px-4 py-1.5 rounded-full text-[11px] font-bold uppercase tracking-[0.2em]">
              <span className="text-white/95">Visi SMA Negeri 1 Gianyar</span>
              <span className="w-1.5 h-1.5 rotate-45 bg-brand-gold shrink-0" aria-hidden="true" />
              <span className="text-brand-gold-light">Better · Bigger · Faster</span>
            </div>

            <blockquote className="font-display font-bold text-xl sm:text-2xl md:text-[29px] leading-[1.48] tracking-wide text-white drop-shadow-sm">
              <span className="text-brand-gold-light">&ldquo;</span>
              {cleanVisi}
              <span className="text-brand-gold-light">&rdquo;</span>
            </blockquote>

            <div className="ornament-divider justify-center pt-1">
              <span />
            </div>
          </div>
        </section>

        {/* Section 6: Sekapur Sirih Kepala Sekolah + Audio Mars DOSMAN */}
        <section className="relative py-16 sm:py-20 bg-gradient-to-b from-[#F3F9FF] via-white to-[#F8FBFF] border-b border-slate-200/70 overflow-hidden">
          <div
            aria-hidden="true"
            className="absolute inset-0 pointer-events-none bg-patra-light opacity-45"
            style={{
              maskImage: 'radial-gradient(ellipse at center, black 25%, transparent 80%)',
              WebkitMaskImage: 'radial-gradient(ellipse at center, black 25%, transparent 80%)',
            }}
          />

          <div className="relative max-w-6xl mx-auto px-4">
            <div className="relative rounded-3xl bg-white border border-slate-200/85 shadow-[0_24px_60px_-15px_rgba(6,26,46,0.09)] overflow-hidden">
              <div
                aria-hidden="true"
                className="h-1 w-full bg-gradient-to-r from-brand-blue-dark via-brand-blue to-brand-gold"
              />
              <Quote
                aria-hidden="true"
                className="pointer-events-none absolute -top-2 right-6 w-36 h-36 text-brand-blue/[0.045]"
              />

              <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
                {/* Kolom Kiri: Portrait Pedestal */}
                <div className="relative lg:col-span-4 bg-gradient-to-b from-[#EDF6FF] via-[#F6FAFF] to-[#FFFDF6] border-b lg:border-b-0 lg:border-r border-slate-200/75 p-7 sm:p-9 flex flex-col items-center justify-center overflow-hidden">
                  <div
                    aria-hidden="true"
                    className="absolute inset-0 pointer-events-none bg-patra-light opacity-50"
                  />

                  <div className="relative flex flex-col items-center gap-4">
                    <div className="relative p-2.5 rounded-2xl bg-white shadow-[0_18px_38px_-10px_rgba(6,26,46,0.16)] ring-1 ring-brand-gold/40">
                      <span
                        aria-hidden="true"
                        className="absolute -top-1 -left-1 w-4 h-4 border-t-2 border-l-2 border-brand-gold-dark rounded-tl-md"
                      />
                      <span
                        aria-hidden="true"
                        className="absolute -top-1 -right-1 w-4 h-4 border-t-2 border-r-2 border-brand-gold-dark rounded-tr-md"
                      />
                      <span
                        aria-hidden="true"
                        className="absolute -bottom-1 -left-1 w-4 h-4 border-b-2 border-l-2 border-brand-gold-dark rounded-bl-md"
                      />
                      <span
                        aria-hidden="true"
                        className="absolute -bottom-1 -right-1 w-4 h-4 border-b-2 border-r-2 border-brand-gold-dark rounded-br-md"
                      />

                      <div className="w-56 sm:w-60 aspect-[4/5] rounded-xl overflow-hidden bg-slate-100">
                        <img
                          src={
                            settings.kepsekPhoto ||
                            '/uploads/2023/01/319827950_841318756921097_5190525316758093564_n-1-1.jpg'
                          }
                          alt={settings.kepsekName || 'Kepala SMA Negeri 1 Gianyar'}
                          className="w-full h-full object-cover object-top"
                        />
                      </div>
                    </div>

                    <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-white/95 border border-brand-gold/40 shadow-sm text-[11px] font-bold uppercase tracking-[0.16em] text-brand-night">
                      <span className="w-1.5 h-1.5 rounded-full bg-brand-gold-dark" />
                      <span>Kepala Sekolah</span>
                    </span>
                  </div>
                </div>

                {/* Kolom Kanan: Editorial Sambutan & Pemutar Mars */}
                <div className="relative lg:col-span-8 p-7 sm:p-10 lg:p-11 flex flex-col justify-between gap-6">
                  <div className="space-y-4">
                    <div className="flex items-center gap-3">
                      <span className="inline-flex items-center justify-center w-8 h-8 rounded-lg bg-brand-gold/15 text-brand-gold-dark border border-brand-gold/30 shrink-0">
                        <Quote className="w-4 h-4" />
                      </span>
                      <span className="text-[11px] font-bold uppercase tracking-[0.2em] text-brand-blue-dark">
                        Sambutan Kepala Sekolah
                      </span>
                      <div className="hidden sm:block h-px flex-1 bg-gradient-to-r from-brand-gold/50 to-transparent" />
                    </div>

                    <h2 className="font-display text-2xl sm:text-[30px] font-bold text-brand-night leading-snug tracking-tight">
                      {settings.kepsekTitle || 'Sekapur Sirih Kepala SMA Negeri 1 Gianyar'}
                    </h2>

                    <div className="pl-4 sm:pl-5 border-l-2 border-brand-gold/75">
                      <p className="text-slate-600 leading-[1.85] text-[15px] sm:text-base">
                        &ldquo;{cleanKepsekMessage}&rdquo;
                      </p>
                    </div>
                  </div>

                  <div className="space-y-4 pt-5 border-t border-slate-100">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <p className="font-bold text-brand-night text-base sm:text-lg">
                          {settings.kepsekName || 'I Wayan Sudra Astra, S.Pd., M.Pd'}
                        </p>
                        <p className="text-xs font-medium text-slate-500">
                          Kepala SMA Negeri 1 Gianyar
                        </p>
                      </div>
                      <span className="inline-flex items-center self-start sm:self-center px-3 py-1 rounded-full bg-brand-blue/10 border border-brand-blue/20 text-[11px] font-semibold text-brand-blue-dark">
                        Widya Wahana Bhakti
                      </span>
                    </div>

                    {marsAudioSrc && (
                      <MarsAudioPlayer
                        src={marsAudioSrc}
                        title="Mars SMA Negeri 1 Gianyar"
                      />
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Section 7: Prestasi Siswa (8 Kartu: 4 Kolom x 2 Baris) */}
        <section className="relative py-16 sm:py-20 bg-gradient-to-b from-[#FFFDF7] via-[#FBF8F0]/60 to-white border-b border-slate-200/70 overflow-hidden">
          <div
            aria-hidden="true"
            className="absolute inset-0 pointer-events-none bg-patra-light opacity-35"
            style={{
              maskImage: 'radial-gradient(ellipse at center, black 25%, transparent 80%)',
              WebkitMaskImage: 'radial-gradient(ellipse at center, black 25%, transparent 80%)',
            }}
          />

          <div className="relative max-w-7xl mx-auto px-4">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 mb-10 sm:mb-12">
              <div className="space-y-2.5">
                <div className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.2em] text-brand-gold-dark bg-brand-gold/15 border border-brand-gold/35 px-3.5 py-1.5 rounded-full">
                  <Trophy className="w-3.5 h-3.5 text-brand-gold-dark" />
                  <span>Prestasi · Unggul · Berdaya Saing</span>
                </div>
                <h2 className="font-display text-2xl sm:text-4xl font-bold text-brand-night tracking-tight">
                  Prestasi Siswa
                </h2>
                <p className="text-sm sm:text-base text-slate-600 max-w-2xl">
                  Jejak kebanggaan dan capaian gemilang peserta didik SMA Negeri 1 Gianyar di bidang akademik maupun non-akademik.
                </p>
                <div className="flex items-center gap-2 pt-1" aria-hidden="true">
                  <span className="h-0.5 w-10 rounded-full bg-brand-gold-dark" />
                  <span className="w-1.5 h-1.5 rotate-45 bg-brand-gold" />
                  <span className="h-px w-20 bg-gradient-to-r from-brand-gold/60 to-transparent" />
                </div>
              </div>

              <Link
                href="/berita?kategori=Prestasi"
                className="inline-flex items-center gap-2 self-start md:self-auto rounded-full bg-white border border-brand-gold/45 px-5 py-2.5 text-xs sm:text-sm font-bold text-brand-night shadow-sm hover:bg-brand-night hover:text-white hover:border-brand-night transition-all"
              >
                <span>Lihat Semua Prestasi</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            {achievementPosts.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-brand-gold/45 bg-white/80 p-10 text-center text-sm text-slate-600">
                Artikel dengan kategori <span className="font-bold text-brand-night">Prestasi</span> yang sudah diterbitkan akan otomatis tampil di sini.
              </div>
            ) : (
              <>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 lg:gap-6">
                {achievementPosts.slice(0, 8).map((post, idx) => {
                  const coverSrc =
                    post.coverImage || DEFAULT_POST_COVER_IMAGE;
                  const isCurated = Boolean(post.isCurated);
                  return (
                    <article
                      key={post.id}
                      className={`group rounded-2xl border transition-all duration-300 overflow-hidden flex-col hover:-translate-y-1.5 ${
                        idx >= 3 ? 'hidden sm:flex' : 'flex'
                      } ${
                        isCurated
                          ? 'bg-gradient-to-b from-[#FFFDF5] via-white to-white border-amber-300/95 ring-1 ring-amber-200/70 shadow-[0_14px_36px_-12px_rgba(212,175,55,0.28)] hover:shadow-[0_24px_48px_-12px_rgba(212,175,55,0.38)] hover:border-amber-400'
                          : 'bg-white border-slate-200/85 shadow-[0_12px_32px_-12px_rgba(6,26,46,0.08)] hover:shadow-[0_22px_44px_-12px_rgba(212,175,55,0.22)] hover:border-brand-gold/60'
                      }`}
                    >
                      <div
                        aria-hidden="true"
                        className={
                          isCurated
                            ? 'h-1.5 w-full bg-gradient-to-r from-[#0B1F3A] via-[#D4AF37] to-[#F59E0B]'
                            : 'h-1 w-full bg-gradient-to-r from-brand-gold-dark via-brand-gold to-brand-blue'
                        }
                      />
                      <Link
                        href={`/berita/${post.slug}`}
                        className={`relative h-56 sm:h-60 w-full overflow-hidden border-b p-3 flex items-center justify-center ${
                          isCurated
                            ? 'bg-gradient-to-br from-[#FFF6D6] via-[#FFFDF5] to-[#EEF5FF] border-amber-200/70'
                            : 'bg-gradient-to-br from-[#FFF9EB] via-[#F6FAFF] to-[#EDF5FF] border-slate-100'
                        }`}
                      >
                        {isCurated && (
                          <span className="absolute top-2.5 left-2.5 z-20 inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-[#0B1F3A] to-[#132F55] text-[#FEF3C7] border border-[#D4AF37]/80 px-2.5 py-1 text-[10px] font-extrabold tracking-wide shadow-md">
                            <Award className="w-3 h-3 text-[#F59E0B] shrink-0" />
                            <span>Kurasi Puspresnas</span>
                          </span>
                        )}
                        <img
                          src={coverSrc}
                          alt=""
                          aria-hidden="true"
                          className="absolute inset-0 w-full h-full object-cover blur-2xl scale-110 opacity-25 pointer-events-none select-none"
                        />
                        <div
                          aria-hidden="true"
                          className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(255,255,255,0.7)_0%,rgba(253,248,236,0.45)_100%)] pointer-events-none"
                        />
                        <img
                          src={coverSrc}
                          alt={post.title}
                          className="relative z-10 max-h-full max-w-full w-auto h-auto object-contain rounded-lg shadow-[0_8px_22px_-6px_rgba(6,26,46,0.18)] ring-1 ring-black/[0.06] group-hover:scale-[1.03] transition-transform duration-300"
                        />
                      </Link>

                      <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-3.5">
                        <div className="space-y-2.5">
                          <div className="flex items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1 bg-amber-50 text-amber-800 border border-amber-200/80 px-2.5 py-0.5 rounded-full text-[11px] font-bold shrink-0">
                              <Trophy className="w-3 h-3 shrink-0" />
                              <span>{post.category}</span>
                            </span>
                            <span className="text-[11px] text-slate-500 font-medium inline-flex items-center gap-1 text-right">
                              <Calendar className="w-3 h-3 text-brand-gold-dark shrink-0" />
                              <span>{formatEventDateRange(post.eventStartDate, post.eventEndDate, post.publishedAt)}</span>
                            </span>
                          </div>

                          <Link href={`/berita/${post.slug}`} className="block">
                            <h3 className="font-bold text-brand-night text-[15px] sm:text-base leading-snug line-clamp-2 min-h-[2.75rem] group-hover:text-brand-blue transition-colors">
                              {post.title}
                            </h3>
                          </Link>

                          <p className="text-xs sm:text-[13px] text-slate-600 line-clamp-2 leading-relaxed">
                            {post.excerpt}
                          </p>
                        </div>

                        <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                          <Link
                            href={`/berita/${post.slug}`}
                            className="inline-flex items-center justify-between w-full text-xs font-bold text-brand-night group-hover:text-brand-blue transition-colors"
                          >
                            <span>Baca Selengkapnya</span>
                            <span className="w-7 h-7 rounded-full bg-brand-gold/15 text-brand-gold-dark flex items-center justify-center group-hover:bg-brand-night group-hover:text-white transition-all">
                              <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                            </span>
                          </Link>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
              {achievementPosts.length > 3 && (
                <div className="mt-6 text-center sm:hidden">
                  <Link
                    href="/berita?kategori=Prestasi"
                    className="inline-flex items-center gap-2 rounded-full bg-brand-night text-white px-5 py-2.5 text-xs font-bold shadow-sm hover:bg-brand-blue transition-colors"
                  >
                    <span>Lihat Semua Prestasi</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              )}
              </>
            )}
          </div>
        </section>

        {/* Section 8: Dosman Ter-Update (8 Kartu: 4 Kolom x 2 Baris & Gambar Utuh) */}
        <section className="relative py-16 sm:py-20 bg-gradient-to-b from-white via-[#F5FAFF] to-white overflow-hidden">
          <div
            aria-hidden="true"
            className="absolute inset-0 pointer-events-none bg-patra-light opacity-40"
            style={{
              maskImage: 'radial-gradient(ellipse at center, black 25%, transparent 80%)',
              WebkitMaskImage: 'radial-gradient(ellipse at center, black 25%, transparent 80%)',
            }}
          />

          <div className="relative max-w-7xl mx-auto px-4">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-5 mb-10 sm:mb-12">
              <div className="space-y-2.5">
                <div className="inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.2em] text-brand-blue-dark bg-brand-blue/10 border border-brand-blue/20 px-3.5 py-1.5 rounded-full">
                  <Newspaper className="w-3.5 h-3.5 text-brand-blue" />
                  <span>Update · Aktual · Jaya</span>
                </div>
                <h2 className="font-display text-2xl sm:text-4xl font-bold text-brand-night tracking-tight">
                  Dosman Ter-Update
                </h2>
                <p className="text-sm sm:text-base text-slate-600 max-w-2xl">
                  Warta kegiatan terbaru, agenda sekolah, dan pengumuman resmi SMA Negeri 1 Gianyar.
                </p>
                <div className="flex items-center gap-2 pt-1" aria-hidden="true">
                  <span className="h-0.5 w-10 rounded-full bg-brand-gold-dark" />
                  <span className="w-1.5 h-1.5 rotate-45 bg-brand-gold" />
                  <span className="h-px w-20 bg-gradient-to-r from-brand-gold/60 to-transparent" />
                </div>
              </div>

              <Link
                href="/berita"
                className="inline-flex items-center gap-2 self-start md:self-auto rounded-full bg-white border border-brand-blue/30 px-5 py-2.5 text-xs sm:text-sm font-bold text-brand-night shadow-sm hover:bg-brand-blue hover:text-white hover:border-brand-blue transition-all"
              >
                <span>Lihat Semua Berita</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 lg:gap-6">
              {posts.slice(0, 8).map((post, idx) => {
                const coverSrc =
                  post.coverImage || DEFAULT_POST_COVER_IMAGE;
                const orgMeta = getPostOrgBadgeMeta(post);
                return (
                  <article
                    key={post.id}
                    className={`group bg-white rounded-2xl border shadow-[0_12px_32px_-12px_rgba(6,26,46,0.08)] hover:-translate-y-1.5 hover:shadow-[0_22px_44px_-12px_rgba(1,146,220,0.18)] transition-all duration-300 overflow-hidden flex-col ${
                      idx >= 3 ? 'hidden sm:flex' : 'flex'
                    } ${
                      orgMeta ? orgMeta.cardBorderClass : 'border-slate-200/85 hover:border-brand-blue/40'
                    }`}
                  >
                    {orgMeta && (
                      <div aria-hidden="true" className={orgMeta.topBarClass} />
                    )}
                    <Link
                      href={`/berita/${post.slug}`}
                      className="relative h-56 sm:h-60 w-full overflow-hidden bg-gradient-to-br from-[#EAF4FF] via-[#F5FAFF] to-[#FFFDF5] border-b border-slate-100 p-3 flex items-center justify-center"
                    >
                      <img
                        src={coverSrc}
                        alt=""
                        aria-hidden="true"
                        className="absolute inset-0 w-full h-full object-cover blur-2xl scale-110 opacity-30 pointer-events-none select-none"
                      />
                      <div
                        aria-hidden="true"
                        className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(255,255,255,0.68)_0%,rgba(241,247,255,0.42)_100%)] pointer-events-none"
                      />
                      <img
                        src={coverSrc}
                        alt={post.title}
                        className="relative z-10 max-h-full max-w-full w-auto h-auto object-contain rounded-lg shadow-[0_8px_22px_-6px_rgba(6,26,46,0.18)] ring-1 ring-black/[0.06] group-hover:scale-[1.03] transition-transform duration-300"
                      />
                    </Link>

                    <div className="p-4 sm:p-5 flex-1 flex flex-col justify-between gap-3.5">
                      <div className="space-y-2.5">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-1.5 min-w-0">
                            {orgMeta ? (
                              <span className={orgMeta.badgeClass}>
                                <span aria-hidden="true" className={orgMeta.dotClass} />
                                <span>{orgMeta.shortLabel}</span>
                              </span>
                            ) : (
                              <span className="font-bold text-brand-blue-dark bg-brand-blue/10 border border-brand-blue/20 px-2.5 py-0.5 rounded-full text-[11px] shrink-0">
                                {post.category}
                              </span>
                            )}
                            {orgMeta && post.category.toUpperCase() !== orgMeta.shortLabel && (
                              <span className="font-semibold text-slate-600 bg-slate-100 px-2 py-0.5 rounded-full text-[10px] truncate">
                                {post.category}
                              </span>
                            )}
                          </div>
                          <span className="text-[11px] text-slate-500 font-medium inline-flex items-center gap-1 text-right shrink-0">
                            <Calendar className="w-3 h-3 text-brand-gold-dark shrink-0" />
                            <span>{formatEventDateRange(post.eventStartDate, post.eventEndDate, post.publishedAt)}</span>
                          </span>
                        </div>

                        <Link href={`/berita/${post.slug}`} className="block">
                          <h3 className="font-bold text-brand-night text-[15px] sm:text-base leading-snug line-clamp-2 min-h-[2.75rem] group-hover:text-brand-blue transition-colors">
                            {post.title}
                          </h3>
                        </Link>

                        <p className="text-xs sm:text-[13px] text-slate-600 line-clamp-2 leading-relaxed">
                          {post.excerpt}
                        </p>
                      </div>

                      <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                        <Link
                          href={`/berita/${post.slug}`}
                          className="inline-flex items-center justify-between w-full text-xs font-bold text-brand-blue-dark group-hover:text-brand-blue transition-colors"
                        >
                          <span>Baca Selengkapnya</span>
                          <span className="w-7 h-7 rounded-full bg-brand-blue/10 text-brand-blue flex items-center justify-center group-hover:bg-brand-blue group-hover:text-white transition-all">
                            <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                          </span>
                        </Link>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
            {posts.length > 3 && (
              <div className="mt-6 text-center sm:hidden">
                <Link
                  href="/berita"
                  className="inline-flex items-center gap-2 rounded-full bg-brand-blue text-white px-5 py-2.5 text-xs font-bold shadow-sm hover:bg-brand-night transition-colors"
                >
                  <span>Lihat Semua Berita</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            )}
          </div>
        </section>

        {/* Section 9-13: Galeri TGM & SISPALA */}
        <GallerySection galleries={galleries} />
      </main>

      {/* Section 14-16: Footer, Google Maps, Copyright */}
      <SiteFooter settings={settings} />

      {/* Popup Majalah Malini */}
      <MaliniPopupModal settings={settings} />
    </div>
  );
}
