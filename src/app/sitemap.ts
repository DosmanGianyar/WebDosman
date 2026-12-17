import type { MetadataRoute } from 'next';
import { getNavigationPages, getPosts } from '@/lib/data';
import { getExtracurriculars } from '@/lib/extracurriculars';

export const dynamic = 'force-dynamic';

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://sman1-gianyar.sch.id';

const NON_NAVIGABLE_PARENT_SLUGS = new Set([
  'profil',
  'kurikulum',
  'kesiswaan',
  'sarpras',
  'humas',
]);

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${SITE_URL}/`, lastModified: now, changeFrequency: 'daily', priority: 1.0 },
    { url: `${SITE_URL}/berita`, lastModified: now, changeFrequency: 'daily', priority: 0.9 },
    { url: `${SITE_URL}/galeri`, lastModified: now, changeFrequency: 'weekly', priority: 0.8 },
    { url: `${SITE_URL}/unduhan`, lastModified: now, changeFrequency: 'weekly', priority: 0.8 },
    { url: `${SITE_URL}/sebaran-ptn`, lastModified: now, changeFrequency: 'monthly', priority: 0.8 },
    { url: `${SITE_URL}/tracer-study`, lastModified: now, changeFrequency: 'weekly', priority: 0.85 },
    { url: `${SITE_URL}/aplikasi/simak-dosman`, lastModified: now, changeFrequency: 'monthly', priority: 0.7 },
    { url: `${SITE_URL}/aplikasi/exam-dosman`, lastModified: now, changeFrequency: 'monthly', priority: 0.7 },
    { url: `${SITE_URL}/aplikasi/evoting-osis`, lastModified: now, changeFrequency: 'monthly', priority: 0.7 },
  ];

  const [posts, pages, extras] = await Promise.all([
    getPosts({ limit: 500 }).catch(() => []),
    getNavigationPages().catch(() => []),
    getExtracurriculars({ activeOnly: true }).catch(() => []),
  ]);

  const postRoutes: MetadataRoute.Sitemap = posts.map((p) => ({
    url: `${SITE_URL}/berita/${encodeURIComponent(p.slug)}`,
    lastModified: p.publishedAt ? new Date(p.publishedAt) : now,
    changeFrequency: 'monthly',
    priority: 0.75,
  }));

  const pageRoutes: MetadataRoute.Sitemap = pages
    .filter((pg) => pg.slug && !NON_NAVIGABLE_PARENT_SLUGS.has(pg.slug))
    .map((pg) => ({
      url: `${SITE_URL}/halaman/${encodeURIComponent(pg.slug)}`,
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 0.7,
    }));

  const extraRoutes: MetadataRoute.Sitemap = extras.map((ex) => ({
    url: `${SITE_URL}/ekstrakurikuler/${ex.id}`,
    lastModified: ex.updatedAt ? new Date(ex.updatedAt) : now,
    changeFrequency: 'monthly',
    priority: 0.65,
  }));

  return [...staticRoutes, ...postRoutes, ...pageRoutes, ...extraRoutes];
}
