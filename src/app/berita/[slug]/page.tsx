import React from 'react';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, Calendar, Tag } from 'lucide-react';
import SiteHeader from '@/components/SiteHeader';
import SiteFooter from '@/components/SiteFooter';
import { getMenuTree, getPostBySlug, getPosts, getSiteSettings } from '@/lib/data';

export const dynamic = 'force-dynamic';

function formatDateID(iso: string) {
  try {
    return new Date(iso).toLocaleDateString('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    });
  } catch {
    return iso;
  }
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

  const related = recentPosts.filter((p) => p.slug !== post.slug).slice(0, 4);

  return (
    <div className="min-h-screen flex flex-col bg-white">
      <SiteHeader settings={settings} menus={getMenuTree()} />

      <main className="flex-1 bg-[#f8fafc] py-10">
        <div className="max-w-7xl mx-auto px-4 grid grid-cols-1 lg:grid-cols-12 gap-8">
          <article className="lg:col-span-8 bg-white rounded-2xl border border-slate-200 p-6 sm:p-10 shadow-sm space-y-6">
            <Link
              href="/berita"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#058fd3] hover:text-[#16163f]"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Kembali ke Daftar Berita</span>
            </Link>

            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-3 text-xs">
                <span className="inline-flex items-center gap-1 font-semibold text-[#058fd3] bg-[#058fd3]/10 px-3 py-1 rounded-full">
                  <Tag className="w-3.5 h-3.5" />
                  {post.category}
                </span>
                <span className="inline-flex items-center gap-1 text-slate-500">
                  <Calendar className="w-3.5 h-3.5" />
                  {formatDateID(post.publishedAt)}
                </span>
              </div>
              <h1 className="text-2xl sm:text-4xl font-bold text-[#16163f] leading-tight">
                {post.title}
              </h1>
            </div>

            {post.coverImage && (
              <div className="rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
                <img
                  src={post.coverImage}
                  alt={post.title}
                  className="w-full max-h-[460px] object-cover"
                />
              </div>
            )}

            <div
              className="wp-content"
              dangerouslySetInnerHTML={{ __html: post.content }}
            />
          </article>

          <aside className="lg:col-span-4 space-y-6">
            <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-sm space-y-4">
              <h2 className="font-bold text-lg text-[#16163f] border-b border-slate-200 pb-2">
                Berita Terbaru Lainnya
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
                      className="w-20 h-16 rounded-lg object-cover shrink-0 bg-slate-100"
                    />
                    <div className="space-y-1">
                      <h3 className="text-sm font-semibold text-[#16163f] line-clamp-2 group-hover:text-[#058fd3]">
                        {item.title}
                      </h3>
                      <p className="text-xs text-slate-500">{formatDateID(item.publishedAt)}</p>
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
