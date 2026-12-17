import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  Calendar,
  Compass,
  Images,
  MapPin,
  Newspaper,
  Search,
  Smartphone,
  Tag,
  Trophy,
  Users,
} from 'lucide-react';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import PostGalleryGrid from '@/components/PostGalleryGrid';
import InstagramEmbedList from '@/components/InstagramEmbedList';
import PostSocialLinksBox from '@/components/PostSocialLinksBox';
import AchievementArticleView from '@/components/AchievementArticleView';
import ArticleHtmlContent from '@/components/ArticleHtmlContent';
import ShareArticleButtons from '@/components/ShareArticleButtons';
import SchoolSocialLinks from '@/components/SchoolSocialLinks';
import { getGalleries, getMenuTree, getPostBySlug, getPosts, getSiteSettings, isAchievementCategory } from '@/lib/data';
import { formatAgendaDateBadge, getUpcomingAgendas } from '@/lib/agendas';
import { formatEventDateRange } from '@/lib/eventDate';
import { extractInstagramEmbedsFromHtml } from '@/lib/instagram';
import { getPostCoverImage } from '@/lib/postDefaults';
import { getPostOrgBadgeMeta } from '@/lib/postOrgStyle';
import { parsePostSocialLinks } from '@/lib/postSocialLinks';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPostBySlug(slug);
  if (!post) {
    return {
      title: 'Artikel Tidak Ditemukan — SMA Negeri 1 Gianyar',
    };
  }

  const description =
    (post.excerpt || '').trim() ||
    `Informasi resmi ${post.category} dari SMA Negeri 1 Gianyar (DOSMAN).`;
  const coverUrl = getPostCoverImage(post.coverImage);

  return {
    title: `${post.title} — SMA Negeri 1 Gianyar`,
    description,
    alternates: {
      canonical: `/berita/${post.slug}`,
    },
    openGraph: {
      type: 'article',
      locale: 'id_ID',
      siteName: 'SMA Negeri 1 Gianyar (DOSMAN)',
      title: post.title,
      description,
      publishedTime: post.publishedAt,
      images: [
        {
          url: coverUrl,
          alt: post.title,
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title: post.title,
      description,
      images: [coverUrl],
    },
  };
}

export default async function BeritaDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [settings, post, recentPosts] = await Promise.all([
    getSiteSettings(),
    getPostBySlug(slug),
    getPosts({ limit: 5 }),
  ]);

  if (!post) {
    notFound();
  }

  const coverImage = getPostCoverImage(post.coverImage);
  const orgMeta = getPostOrgBadgeMeta(post);
  const isAchievement = isAchievementCategory(post.category);
  const [linkedGalleries, streamPosts, crossStreamPosts] = await Promise.all([
    getGalleries({ postId: post.id }),
    isAchievement
      ? getPosts({ categoryContains: 'Prestasi', limit: 300 })
      : getPosts({ excludeCategory: 'Prestasi', limit: 300 }),
    isAchievement
      ? getPosts({ excludeCategory: 'Prestasi', limit: 4 })
      : getPosts({ categoryContains: 'Prestasi', limit: 4 }),
  ]);
  const currentStreamIdx = streamPosts.findIndex((p) => p.slug === post.slug);
  const prevStreamPost = currentStreamIdx > 0 ? streamPosts[currentStreamIdx - 1] : null;
  const nextStreamPost =
    currentStreamIdx >= 0 && currentStreamIdx < streamPosts.length - 1
      ? streamPosts[currentStreamIdx + 1]
      : null;
  const achievementCandidates = isAchievement ? streamPosts.slice(0, 8) : streamPosts.slice(0, 8);
  const instagramEmbeds = extractInstagramEmbedsFromHtml(post.content);
  const socialLinks = parsePostSocialLinks(post.socialLinksJson);
  const upcomingAgendas = getUpcomingAgendas(settings.agendasJson, 3);
  const primaryRelated = achievementCandidates.filter((p) => p.slug !== post.slug);
  const related = (
    primaryRelated.length >= 6 || !isAchievement
      ? primaryRelated
      : [
          ...primaryRelated,
          ...recentPosts.filter(
            (p) => p.slug !== post.slug && !primaryRelated.some((pr) => pr.slug === p.slug)
          ),
        ]
  ).slice(0, 6);
  const sidebarCategories = [
    { label: 'Semua Berita', href: '/berita', active: !isAchievement && post.category === 'Berita' },
    { label: 'Prestasi Siswa', href: '/berita?kategori=Prestasi', active: isAchievement },
    {
      label: 'Kegiatan Sekolah',
      href: '/berita?kategori=Kegiatan+Sekolah',
      active: post.category.toLowerCase() === 'kegiatan sekolah',
    },
    {
      label: 'Kegiatan Ekstra',
      href: '/berita?kategori=Kegiatan+Ekstra',
      active: post.category.toLowerCase() === 'kegiatan ekstra',
    },
    {
      label: 'Pengumuman',
      href: '/berita?kategori=Pengumuman',
      active: post.category.toLowerCase() === 'pengumuman',
    },
  ];

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://sman1-gianyar.sch.id';
  const postUrl = `${siteUrl}/berita/${post.slug}`;
  const imageUrl = coverImage.startsWith('http')
    ? coverImage
    : `${siteUrl}${coverImage.startsWith('/') ? '' : '/'}${coverImage}`;

  const articleJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'NewsArticle',
    headline: post.title,
    description: (post.excerpt || '').trim() || `Informasi resmi ${post.category} SMA Negeri 1 Gianyar.`,
    image: [imageUrl],
    datePublished: post.publishedAt,
    dateModified: post.publishedAt,
    articleSection: post.category,
    mainEntityOfPage: { '@type': 'WebPage', '@id': postUrl },
    author: { '@type': 'Organization', name: 'SMA Negeri 1 Gianyar (DOSMAN)' },
    publisher: {
      '@type': 'Organization',
      name: 'SMA Negeri 1 Gianyar (DOSMAN)',
      logo: { '@type': 'ImageObject', url: `${siteUrl}/images/logo-dosman.webp?v=3` },
    },
  };

  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Beranda', item: `${siteUrl}/` },
      {
        '@type': 'ListItem',
        position: 2,
        name: isAchievement ? 'Prestasi Siswa' : 'Berita',
        item: isAchievement ? `${siteUrl}/berita?kategori=Prestasi` : `${siteUrl}/berita`,
      },
      { '@type': 'ListItem', position: 3, name: post.title, item: postUrl },
    ],
  };

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(articleJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      <SiteHeader settings={settings} menus={getMenuTree(settings.navMenuJson)} />

      <main className="flex-1 bg-[#f8fafc] py-10">
        <div className="max-w-7xl mx-auto px-4 grid grid-cols-1 lg:grid-cols-12 gap-8">
          <article className="lg:col-span-8 bg-white rounded-2xl border border-slate-200 p-6 sm:p-10 shadow-sm space-y-6">
            <Link
              href={isAchievement ? '/berita?kategori=Prestasi' : '/berita'}
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#058fd3] hover:text-[#16163f]"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>{isAchievement ? 'Kembali ke Daftar Prestasi' : 'Kembali ke Daftar Berita'}</span>
            </Link>

            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-3 text-xs">
                {Boolean(post.isCurated) && isAchievement && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#0B1F3A] to-[#132F55] text-[#FEF3C7] border border-[#D4AF37]/80 px-3 py-1 font-extrabold tracking-wide shadow-xs">
                    <Award className="w-3.5 h-3.5 text-[#F59E0B] shrink-0" />
                    <span>Terkurasi Puspresnas</span>
                  </span>
                )}
                {orgMeta && (
                  <span className={orgMeta.badgeClass}>
                    <span aria-hidden="true" className={orgMeta.dotClass} />
                    <span>{orgMeta.fullLabel}</span>
                  </span>
                )}
                <span className="inline-flex items-center gap-1 font-semibold text-[#058fd3] bg-[#058fd3]/10 px-3 py-1 rounded-full">
                  <Tag className="w-3.5 h-3.5" />
                  {post.category}
                </span>
                <span className="inline-flex items-center gap-1 text-slate-500">
                  <Calendar className="w-3.5 h-3.5" />
                  {formatEventDateRange(post.eventStartDate, post.eventEndDate, post.publishedAt)}
                </span>
              </div>
              <h1 className="text-2xl sm:text-4xl font-bold text-[#16163f] leading-tight">
                {post.title}
              </h1>
              <div className="pt-1">
                <ShareArticleButtons title={post.title} category={post.category} />
              </div>
            </div>

            <div className="relative rounded-xl overflow-hidden border border-slate-200 bg-gradient-to-br from-[#EAF4FF] via-[#F5FAFF] to-[#FFFDF5] p-3 sm:p-5 flex items-center justify-center max-h-[540px]">
              <img
                src={coverImage}
                alt=""
                aria-hidden="true"
                className="absolute inset-0 w-full h-full object-cover blur-2xl scale-110 opacity-30 pointer-events-none select-none"
              />
              <div
                aria-hidden="true"
                className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(255,255,255,0.68)_0%,rgba(241,247,255,0.42)_100%)] pointer-events-none"
              />
              <img
                src={coverImage}
                alt={post.title}
                className="relative z-10 max-h-[500px] max-w-full w-auto h-auto object-contain rounded-xl shadow-[0_10px_28px_-6px_rgba(6,26,46,0.18)] ring-1 ring-black/[0.06]"
              />
            </div>

            {isAchievement ? (
              <AchievementArticleView html={post.content} />
            ) : (
              <ArticleHtmlContent
                html={post.content}
                className="wp-content dosman-page-content"
              />
            )}

            {instagramEmbeds.length > 0 && (
              <InstagramEmbedList embeds={instagramEmbeds} />
            )}

            {socialLinks.length > 0 && (
              <PostSocialLinksBox links={socialLinks} unitName={post.unit || undefined} />
            )}

            {linkedGalleries.length > 0 && (
              <PostGalleryGrid items={linkedGalleries} postTitle={post.title} />
            )}

            <div className="pt-5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs font-semibold text-slate-500">
                Bagikan informasi ini:
              </span>
              <ShareArticleButtons title={post.title} category={post.category} />
            </div>

            {(prevStreamPost || nextStreamPost) && (
              <nav
                aria-label={isAchievement ? 'Navigasi prestasi sebelumnya dan selanjutnya' : 'Navigasi artikel sebelumnya dan selanjutnya'}
                className="pt-5 border-t border-slate-200/80 grid grid-cols-1 sm:grid-cols-2 gap-3"
              >
                {prevStreamPost ? (
                  <Link
                    href={`/berita/${prevStreamPost.slug}`}
                    className="group flex items-center gap-3 rounded-2xl bg-slate-50/70 hover:bg-white border border-slate-200/90 hover:border-[#058fd3]/50 hover:shadow-md p-3.5 transition-all"
                  >
                    <span className="w-9 h-9 rounded-xl bg-[#058fd3]/10 text-[#058fd3] group-hover:bg-[#058fd3] group-hover:text-white flex items-center justify-center shrink-0 transition-colors">
                      <ArrowLeft className="w-4 h-4" />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400">
                        {isAchievement ? 'Prestasi Sebelumnya' : 'Artikel Sebelumnya'}
                      </div>
                      <div className="text-xs sm:text-sm font-bold text-[#16163f] group-hover:text-[#058fd3] line-clamp-2 leading-snug transition-colors">
                        {prevStreamPost.title}
                      </div>
                    </div>
                  </Link>
                ) : (
                  <div className="hidden sm:block" />
                )}

                {nextStreamPost ? (
                  <Link
                    href={`/berita/${nextStreamPost.slug}`}
                    className="group flex items-center justify-end gap-3 rounded-2xl bg-slate-50/70 hover:bg-white border border-slate-200/90 hover:border-[#058fd3]/50 hover:shadow-md p-3.5 transition-all text-right"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="text-[10.5px] font-bold uppercase tracking-wider text-slate-400">
                        {isAchievement ? 'Prestasi Selanjutnya' : 'Artikel Selanjutnya'}
                      </div>
                      <div className="text-xs sm:text-sm font-bold text-[#16163f] group-hover:text-[#058fd3] line-clamp-2 leading-snug transition-colors">
                        {nextStreamPost.title}
                      </div>
                    </div>
                    <span className="w-9 h-9 rounded-xl bg-[#058fd3]/10 text-[#058fd3] group-hover:bg-[#058fd3] group-hover:text-white flex items-center justify-center shrink-0 transition-colors">
                      <ArrowRight className="w-4 h-4" />
                    </span>
                  </Link>
                ) : (
                  <div className="hidden sm:block" />
                )}
              </nav>
            )}
          </article>

          <aside className="lg:col-span-4 space-y-6">
            {/* 1. Pencarian & Kategori Cepat */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
              <div className="flex items-center gap-2 text-sm font-bold text-[#16163f]">
                <Search className="w-4 h-4 text-[#058fd3]" />
                <h2>Cari Berita &amp; Prestasi</h2>
              </div>
              <form action="/berita" method="GET" className="flex items-center gap-2">
                {isAchievement && <input type="hidden" name="kategori" value="Prestasi" />}
                <input
                  type="search"
                  name="q"
                  placeholder={isAchievement ? 'Cari prestasi siswa...' : 'Cari judul berita...'}
                  className="flex-1 min-w-0 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2 text-sm text-slate-800 placeholder:text-slate-400 focus:bg-white focus:border-[#058fd3] focus:outline-none focus:ring-2 focus:ring-[#058fd3]/15 transition-all"
                />
                <button
                  type="submit"
                  className="inline-flex items-center justify-center rounded-xl bg-[#058fd3] hover:bg-[#047ab5] text-white px-3.5 py-2 text-xs font-bold shadow-xs transition-colors shrink-0"
                >
                  Cari
                </button>
              </form>
              <div className="pt-1 flex flex-wrap gap-1.5">
                {sidebarCategories.map((cat) => (
                  <Link
                    key={cat.label}
                    href={cat.href}
                    className={`inline-flex items-center rounded-full px-3 py-1 text-xs font-semibold border transition-colors ${
                      cat.active
                        ? 'bg-[#16163f] text-white border-[#16163f]'
                        : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-[#058fd3] hover:text-[#058fd3]'
                    }`}
                  >
                    {cat.label}
                  </Link>
                ))}
              </div>
            </div>

            {/* 2. Artikel / Prestasi Terbaru Lainnya */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
              <div className="flex items-center justify-between gap-2 border-b border-slate-200 pb-2.5">
                <h2 className="font-bold text-base text-[#16163f] flex items-center gap-2">
                  {isAchievement ? (
                    <Trophy className="w-4 h-4 text-[#d3b574] shrink-0" />
                  ) : (
                    <Newspaper className="w-4 h-4 text-[#058fd3] shrink-0" />
                  )}
                  <span>{isAchievement ? 'Prestasi Terbaru Lainnya' : 'Berita Terbaru Lainnya'}</span>
                </h2>
              </div>
              <div className="space-y-3.5">
                {related.map((item) => (
                  <Link
                    key={item.id}
                    href={`/berita/${item.slug}`}
                    className="flex items-start gap-3 group"
                  >
                    <img
                      src={getPostCoverImage(item.coverImage)}
                      alt={item.title}
                      className="w-20 h-16 rounded-lg object-contain bg-slate-50 border border-slate-200/80 p-0.5 shrink-0"
                    />
                    <div className="min-w-0 flex-1 space-y-1">
                      {Boolean(item.isCurated) && isAchievementCategory(item.category) && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#0B1F3A] text-[#FEF3C7] border border-[#D4AF37]/70 px-2 py-0.5 text-[10px] font-bold">
                          <Award className="w-2.5 h-2.5 text-[#F59E0B]" />
                          Kurasi Puspresnas
                        </span>
                      )}
                      <h3 className="text-sm font-semibold text-[#16163f] line-clamp-2 leading-snug group-hover:text-[#058fd3] transition-colors">
                        {item.title}
                      </h3>
                      <p className="text-xs text-slate-500">
                        {formatEventDateRange(item.eventStartDate, item.eventEndDate, item.publishedAt)}
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
              <div className="pt-2 border-t border-slate-100">
                <Link
                  href={isAchievement ? '/berita?kategori=Prestasi' : '/berita'}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-[#058fd3] hover:text-[#16163f] transition-colors"
                >
                  <span>{isAchievement ? 'Lihat Semua Prestasi Siswa' : 'Lihat Semua Berita'}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>

            {/* 3. Sorotan Lintas Kategori (Dosman Ter-Update / Prestasi Siswa) */}
            {crossStreamPosts.length > 0 && (
              <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
                <div className="flex items-center justify-between gap-2 border-b border-slate-200 pb-2.5">
                  <h2 className="font-bold text-base text-[#16163f] flex items-center gap-2">
                    {isAchievement ? (
                      <Newspaper className="w-4 h-4 text-[#058fd3] shrink-0" />
                    ) : (
                      <Trophy className="w-4 h-4 text-[#d3b574] shrink-0" />
                    )}
                    <span>{isAchievement ? 'Dosman Ter-Update' : 'Prestasi Siswa Terbaru'}</span>
                  </h2>
                </div>
                <div className="space-y-3.5">
                  {crossStreamPosts.map((item) => (
                    <Link
                      key={item.id}
                      href={`/berita/${item.slug}`}
                      className="flex items-start gap-3 group"
                    >
                      <img
                        src={getPostCoverImage(item.coverImage)}
                        alt={item.title}
                        className="w-16 h-14 rounded-lg object-contain bg-slate-50 border border-slate-200/80 p-0.5 shrink-0"
                      />
                      <div className="min-w-0 flex-1 space-y-1">
                        {Boolean(item.isCurated) && isAchievementCategory(item.category) && (
                          <span className="inline-flex items-center gap-1 rounded-full bg-[#0B1F3A] text-[#FEF3C7] border border-[#D4AF37]/70 px-2 py-0.5 text-[10px] font-bold">
                            <Award className="w-2.5 h-2.5 text-[#F59E0B]" />
                            Kurasi Puspresnas
                          </span>
                        )}
                        <h3 className="text-xs sm:text-sm font-semibold text-[#16163f] line-clamp-2 leading-snug group-hover:text-[#058fd3] transition-colors">
                          {item.title}
                        </h3>
                        <p className="text-[11px] text-slate-500">
                          {formatEventDateRange(item.eventStartDate, item.eventEndDate, item.publishedAt)}
                        </p>
                      </div>
                    </Link>
                  ))}
                </div>
                <div className="pt-2 border-t border-slate-100">
                  <Link
                    href={isAchievement ? '/berita' : '/berita?kategori=Prestasi'}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-[#058fd3] hover:text-[#16163f] transition-colors"
                  >
                    <span>{isAchievement ? 'Jelajahi Dosman Ter-Update' : 'Lihat Semua Prestasi'}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            )}

            {/* 4. Agenda Terdekat Sekolah */}
            {upcomingAgendas.length > 0 && (
              <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-3.5">
                <div className="flex items-center justify-between gap-2 border-b border-slate-200 pb-2.5">
                  <h2 className="font-bold text-base text-[#16163f] flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-[#058fd3] shrink-0" />
                    <span>Agenda Terdekat</span>
                  </h2>
                </div>
                <div className="space-y-3">
                  {upcomingAgendas.map((ag) => {
                    const badge = formatAgendaDateBadge(ag.date);
                    return (
                      <div
                        key={ag.id}
                        className="flex items-start gap-3 rounded-xl bg-slate-50/80 border border-slate-200/70 p-3"
                      >
                        <div className="w-11 rounded-lg bg-[#16163f] text-white text-center py-1.5 shrink-0">
                          <div className="text-sm font-extrabold leading-none">{badge.day}</div>
                          <div className="text-[10px] font-semibold uppercase tracking-wider text-[#d3b574] mt-0.5">
                            {badge.month}
                          </div>
                        </div>
                        <div className="min-w-0 flex-1 space-y-0.5">
                          <div className="text-xs sm:text-sm font-bold text-[#16163f] leading-snug line-clamp-2">
                            {ag.title}
                          </div>
                          {ag.location && (
                            <div className="flex items-center gap-1 text-[11px] text-slate-500">
                              <MapPin className="w-3 h-3 text-[#058fd3] shrink-0" />
                              <span className="truncate">{ag.location}</span>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* 5. Akses Cepat & Media Sosial Resmi */}
            <div className="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm space-y-4">
              <div className="flex items-center gap-2 border-b border-slate-200 pb-2.5">
                <Compass className="w-4 h-4 text-[#058fd3] shrink-0" />
                <h2 className="font-bold text-base text-[#16163f]">Jelajahi DOSMAN</h2>
              </div>
              <div className="grid grid-cols-2 gap-2.5">
                <Link
                  href="/aplikasi/simak-dosman"
                  className="flex items-center gap-2 rounded-xl border border-slate-200/90 bg-slate-50/70 hover:bg-[#058fd3]/5 hover:border-[#058fd3]/50 px-3 py-2.5 text-xs font-bold text-[#16163f] hover:text-[#058fd3] transition-colors"
                >
                  <Smartphone className="w-4 h-4 text-[#058fd3] shrink-0" />
                  <span className="truncate">SIMAK DOSMAN</span>
                </Link>
                <Link
                  href="/halaman/ekstrakulikuler"
                  className="flex items-center gap-2 rounded-xl border border-slate-200/90 bg-slate-50/70 hover:bg-[#058fd3]/5 hover:border-[#058fd3]/50 px-3 py-2.5 text-xs font-bold text-[#16163f] hover:text-[#058fd3] transition-colors"
                >
                  <Trophy className="w-4 h-4 text-[#d3b574] shrink-0" />
                  <span className="truncate">Ekstrakurikuler</span>
                </Link>
                <Link
                  href="/galeri"
                  className="flex items-center gap-2 rounded-xl border border-slate-200/90 bg-slate-50/70 hover:bg-[#058fd3]/5 hover:border-[#058fd3]/50 px-3 py-2.5 text-xs font-bold text-[#16163f] hover:text-[#058fd3] transition-colors"
                >
                  <Images className="w-4 h-4 text-[#058fd3] shrink-0" />
                  <span className="truncate">Galeri Foto</span>
                </Link>
                <Link
                  href="/halaman/profil-guru-pegawai"
                  className="flex items-center gap-2 rounded-xl border border-slate-200/90 bg-slate-50/70 hover:bg-[#058fd3]/5 hover:border-[#058fd3]/50 px-3 py-2.5 text-xs font-bold text-[#16163f] hover:text-[#058fd3] transition-colors"
                >
                  <Users className="w-4 h-4 text-[#058fd3] shrink-0" />
                  <span className="truncate">Guru &amp; Pegawai</span>
                </Link>
              </div>
              <div className="pt-3 border-t border-slate-100 space-y-2.5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  Media Sosial Resmi
                </p>
                <SchoolSocialLinks variant="light" includeMaps={false} />
              </div>
            </div>
          </aside>
        </div>
      </main>

      <SiteFooter settings={settings} />
    </div>
  );
}
