import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { Calendar, Search, ArrowRight, Newspaper, Trophy, Award } from 'lucide-react';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import Pagination from '@/components/Pagination';
import { getMenuTree, getPosts, getSiteSettings, isAchievementCategory } from '@/lib/data';
import { formatEventDateRange } from '@/lib/eventDate';
import { paginateItems, parsePageParam } from '@/lib/pagination';
import { DEFAULT_POST_COVER_IMAGE } from '@/lib/postDefaults';
import { getPostOrgBadgeMeta } from '@/lib/postOrgStyle';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Berita & Prestasi Siswa — SMA Negeri 1 Gianyar (DOSMAN)',
  description:
    'Arsip berita terkini, pengumuman resmi, dan capaian prestasi siswa SMA Negeri 1 Gianyar (DOSMAN).',
  alternates: { canonical: '/berita' },
};

const POSTS_PER_PAGE = 12;

export default async function BeritaListPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; kategori?: string; page?: string }>;
}) {
  const params = await searchParams;
  const q = params.q || '';
  const kategori = params.kategori || 'Semua';
  const requestedPage = parsePageParam(params.page);

  const isAchievementView = isAchievementCategory(kategori);

  const [settings, allPosts, filteredPosts] = await Promise.all([
    getSiteSettings(),
    isAchievementView
      ? Promise.resolve([])
      : getPosts({ excludeCategory: 'Prestasi', limit: 1000 }),
    isAchievementView
      ? getPosts({ q, categoryContains: 'Prestasi', limit: 1000 })
      : getPosts({
          q,
          category: kategori,
          excludeCategory: 'Prestasi',
          limit: 1000,
        }),
  ]);

  const pagination = paginateItems(filteredPosts, requestedPage, POSTS_PER_PAGE);

  const buildPageHref = (page: number) => {
    const qs = new URLSearchParams();
    if (kategori && kategori !== 'Semua') qs.set('kategori', kategori);
    if (q.trim()) qs.set('q', q.trim());
    if (page > 1) qs.set('page', String(page));
    const query = qs.toString();
    return query ? `/berita?${query}` : '/berita';
  };

  const rawCategories = Array.from(
    new Set(allPosts.map((p) => p.category).filter((c) => !isAchievementCategory(c)))
  );
  const categories = ['Semua', ...rawCategories];

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <SiteHeader settings={settings} menus={getMenuTree(settings.navMenuJson)} />

      <main className="flex-1 bg-[#f8fafc] py-10">
        <div className="max-w-7xl mx-auto px-4 space-y-8">
          <div className="bg-[#16163f] text-white rounded-2xl p-6 sm:p-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-[#d3b574]">
                {isAchievementView ? <Trophy className="w-4 h-4" /> : <Newspaper className="w-4 h-4" />}
                <span>{isAchievementView ? 'Jejak Kebanggaan & Juara' : 'Warta & Pengumuman Resmi'}</span>
              </div>
              <h1 className="text-2xl sm:text-4xl font-bold">
                {isAchievementView ? 'Prestasi Siswa' : 'Dosman Ter-Update'}
              </h1>
              <p className="text-slate-300 text-sm">
                {isAchievementView
                  ? 'Kumpulan artikel capaian prestasi akademik dan non-akademik peserta didik SMA Negeri 1 Gianyar.'
                  : 'Kumpulan berita kegiatan sekolah, organisasi siswa, ekstrakurikuler, dan pengumuman resmi SMA Negeri 1 Gianyar.'}
              </p>
            </div>

            <form method="GET" action="/berita" className="flex items-center gap-2 w-full md:w-80">
              <input
                type="text"
                name="q"
                defaultValue={q}
                placeholder="Cari judul berita..."
                className="flex-1 rounded-lg px-3.5 py-2.5 text-sm text-slate-900 bg-white focus:outline-none"
              />
              {kategori !== 'Semua' && <input type="hidden" name="kategori" value={kategori} />}
              <button
                type="submit"
                className="px-4 py-2.5 rounded-lg bg-[#058fd3] hover:bg-[#02d3c9] text-white text-sm font-semibold inline-flex items-center gap-1"
              >
                <Search className="w-4 h-4" />
                <span>Cari</span>
              </button>
            </form>
          </div>

          {/* Filter Kategori */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            {isAchievementView ? (
              <Link
                href="/berita"
                className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs sm:text-sm font-semibold border border-slate-300 bg-white text-slate-700 hover:border-[#058fd3] hover:text-[#058fd3] transition-colors"
              >
                <Newspaper className="w-3.5 h-3.5" />
                <span>Lihat Dosman Ter-Update</span>
              </Link>
            ) : (
              <>
                <div className="flex flex-wrap gap-2">
                  {categories.map((cat) => {
                    const active = cat === kategori;
                    const href =
                      cat === 'Semua'
                        ? q
                          ? `/berita?q=${encodeURIComponent(q)}`
                          : '/berita'
                        : `/berita?kategori=${encodeURIComponent(cat)}${q ? `&q=${encodeURIComponent(q)}` : ''}`;
                    return (
                      <Link
                        key={cat}
                        href={href}
                        className={`px-4 py-1.5 rounded-full text-xs sm:text-sm font-semibold border transition-colors ${
                          active
                            ? 'bg-[#058fd3] text-white border-[#058fd3]'
                            : 'bg-white text-slate-700 border-slate-300 hover:border-[#058fd3]'
                        }`}
                      >
                        {cat}
                      </Link>
                    );
                  })}
                </div>
                <Link
                  href="/berita?kategori=Prestasi"
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs sm:text-sm font-semibold border border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100 transition-colors"
                >
                  <Trophy className="w-3.5 h-3.5 text-amber-600" />
                  <span>Halaman Prestasi Siswa</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </>
            )}
          </div>

          {pagination.pageItems.length === 0 ? (
            <div className="bg-white rounded-2xl border border-slate-200 p-12 text-center text-slate-500">
              Tidak ada berita yang cocok dengan pencarian Anda.
            </div>
          ) : (
            <>
              <div
                className={
                  isAchievementView
                    ? 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 lg:gap-6'
                    : 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6'
                }
              >
                {pagination.pageItems.map((post) => {
                const coverSrc =
                  post.coverImage || DEFAULT_POST_COVER_IMAGE;
                const orgMeta = getPostOrgBadgeMeta(post);
                const isCurated = Boolean(post.isCurated) && isAchievementCategory(post.category);
                return (
                <article
                  key={post.id}
                  className={`group rounded-xl border overflow-hidden transition-all flex flex-col ${
                    isCurated
                      ? 'bg-gradient-to-b from-[#FFFDF5] via-white to-white border-amber-300/95 ring-1 ring-amber-200/70 shadow-[0_12px_30px_-10px_rgba(212,175,55,0.28)] hover:shadow-lg hover:border-amber-400'
                      : orgMeta
                        ? `bg-white shadow-sm hover:shadow-md ${orgMeta.cardBorderClass}`
                        : 'bg-white border-slate-200 hover:border-[#058fd3] shadow-sm hover:shadow-md'
                  }`}
                >
                  {isCurated ? (
                    <div aria-hidden="true" className="h-1.5 w-full bg-gradient-to-r from-[#0B1F3A] via-[#D4AF37] to-[#F59E0B]" />
                  ) : orgMeta ? (
                    <div aria-hidden="true" className={orgMeta.topBarClass} />
                  ) : null}
                  <Link
                    href={`/berita/${post.slug}`}
                    className={`relative h-64 sm:h-72 w-full overflow-hidden border-b p-3 flex items-center justify-center ${
                      isCurated
                        ? 'bg-gradient-to-br from-[#FFF6D6] via-[#FFFDF5] to-[#EEF5FF] border-amber-200/70'
                        : 'bg-gradient-to-br from-[#EAF4FF] via-[#F5FAFF] to-[#FFFDF5] border-slate-100'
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
                      className="absolute inset-0 w-full h-full object-cover blur-2xl scale-110 opacity-30 pointer-events-none select-none"
                    />
                    <div
                      aria-hidden="true"
                      className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(255,255,255,0.68)_0%,rgba(241,247,255,0.42)_100%)] pointer-events-none"
                    />
                    <img
                      src={coverSrc}
                      alt={post.title}
                      className="relative z-10 max-h-full max-w-full w-auto h-auto object-contain rounded-xl shadow-[0_10px_28px_-6px_rgba(6,26,46,0.18)] ring-1 ring-black/[0.06] group-hover:scale-[1.03] transition-transform duration-300"
                    />
                  </Link>
                  <div className="p-5 flex-1 flex flex-col justify-between gap-3">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <div className="flex flex-wrap items-center gap-1.5">
                          {orgMeta && (
                            <span className={orgMeta.badgeClass}>
                              <span aria-hidden="true" className={orgMeta.dotClass} />
                              <span>{orgMeta.shortLabel}</span>
                            </span>
                          )}
                          <span className="font-semibold text-[#058fd3] bg-[#058fd3]/10 px-2.5 py-0.5 rounded-full">
                            {post.category}
                          </span>
                          {post.unit && !orgMeta && (
                            <span className="font-semibold text-cyan-700 bg-cyan-50 border border-cyan-200 px-2 py-0.5 rounded-full">
                              {post.unit}
                            </span>
                          )}
                        </div>
                        <span className="text-slate-500 inline-flex items-center gap-1">
                          <Calendar className="w-3 h-3" />
                          {formatEventDateRange(post.eventStartDate, post.eventEndDate, post.publishedAt)}
                        </span>
                      </div>
                      <Link href={`/berita/${post.slug}`}>
                        <h2 className="font-bold text-[#16163f] text-base line-clamp-2 hover:text-[#058fd3]">
                          {post.title}
                        </h2>
                      </Link>
                      <p className="text-sm text-slate-600 line-clamp-3">{post.excerpt}</p>
                    </div>
                    <Link
                      href={`/berita/${post.slug}`}
                      className="inline-flex items-center gap-1 text-xs font-bold text-[#058fd3] hover:text-[#16163f]"
                    >
                      <span>Baca Selengkapnya</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                </article>
                );
              })}
              </div>

              <Pagination
                currentPage={pagination.currentPage}
                totalPages={pagination.totalPages}
                totalItems={pagination.totalItems}
                pageSize={POSTS_PER_PAGE}
                itemLabel={isAchievementView ? 'prestasi' : 'artikel'}
                getPageHref={buildPageHref}
                className="bg-white rounded-2xl border border-slate-200/90 px-4 sm:px-5 py-3.5 shadow-2xs"
              />
            </>
          )}
        </div>
      </main>

      <SiteFooter settings={settings} />
    </div>
  );
}
