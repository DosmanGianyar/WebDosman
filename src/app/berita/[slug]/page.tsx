import React from 'react';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, ArrowRight, Calendar, Tag, Award } from 'lucide-react';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import PostGalleryGrid from '@/components/PostGalleryGrid';
import InstagramEmbedList from '@/components/InstagramEmbedList';
import PostSocialLinksBox from '@/components/PostSocialLinksBox';
import AchievementArticleView from '@/components/AchievementArticleView';
import ShareArticleButtons from '@/components/ShareArticleButtons';
import { getGalleries, getMenuTree, getPostBySlug, getPosts, getSiteSettings, isAchievementCategory } from '@/lib/data';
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
  const [linkedGalleries, streamPosts] = await Promise.all([
    getGalleries({ postId: post.id }),
    isAchievement
      ? getPosts({ categoryContains: 'Prestasi', limit: 300 })
      : getPosts({ excludeCategory: 'Prestasi', limit: 300 }),
  ]);
  const currentStreamIdx = streamPosts.findIndex((p) => p.slug === post.slug);
  const prevStreamPost = currentStreamIdx > 0 ? streamPosts[currentStreamIdx - 1] : null;
  const nextStreamPost =
    currentStreamIdx >= 0 && currentStreamIdx < streamPosts.length - 1
      ? streamPosts[currentStreamIdx + 1]
      : null;
  const achievementCandidates = isAchievement ? streamPosts.slice(0, 6) : recentPosts;
  const instagramEmbeds = extractInstagramEmbedsFromHtml(post.content);
  const socialLinks = parsePostSocialLinks(post.socialLinksJson);
  const primaryRelated = achievementCandidates.filter((p) => p.slug !== post.slug);
  const related = (
    primaryRelated.length >= 4 || !isAchievement
      ? primaryRelated
      : [
          ...primaryRelated,
          ...recentPosts.filter(
            (p) => p.slug !== post.slug && !primaryRelated.some((pr) => pr.slug === p.slug)
          ),
        ]
  ).slice(0, 4);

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
              <div
                className="wp-content dosman-page-content"
                dangerouslySetInnerHTML={{ __html: post.content }}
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
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
              <h2 className="font-bold text-lg text-[#16163f] border-b border-slate-200 pb-2">
                {isAchievement ? 'Prestasi Terbaru Lainnya' : 'Berita Terbaru Lainnya'}
              </h2>
              <div className="space-y-4">
                {related.map((item) => (
                  <Link
                    key={item.id}
                    href={`/berita/${item.slug}`}
                    className="flex items-start gap-3 group"
                  >
                    <img
                      src={item.coverImage}
                      alt={item.title}
                      className="w-20 h-16 rounded-lg object-contain bg-slate-50 border border-slate-200/80 p-0.5 shrink-0"
                    />
                    <div className="space-y-1">
                      <h3 className="text-sm font-semibold text-[#16163f] line-clamp-2 group-hover:text-[#058fd3]">
                        {item.title}
                      </h3>
                      <p className="text-xs text-slate-500">
                        {formatEventDateRange(item.eventStartDate, item.eventEndDate, item.publishedAt)}
                      </p>
                    </div>
                  </Link>
                ))}
              </div>
            </div>
          </aside>
        </div>
      </main>

      <SiteFooter settings={settings} />
    </div>
  );
}
