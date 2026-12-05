import wpSeedRaw from '@/data/wp-seed.json';
import { prisma } from './prisma';

export interface StatSlide {
  title: string;
  subtitle: string;
  items: string[];
  bgImage: string;
}

export interface PostDTO {
  id: number;
  slug: string;
  title: string;
  excerpt: string;
  content: string;
  category: string;
  coverImage: string;
  status: string;
  publishedAt: string;
}

export interface PageDTO {
  id: number;
  slug: string;
  title: string;
  content: string;
}

export interface GalleryDTO {
  id: number;
  album: string;
  title: string;
  imageUrl: string;
  sortOrder: number;
}

export interface AppShortcutDTO {
  id: number;
  name: string;
  imageUrl: string;
  targetUrl: string;
  sortOrder: number;
}

export interface MenuItemDTO {
  id: string;
  parent: string;
  label: string;
  href: string;
  order: number;
}

export type SiteSettingsMap = Record<string, string>;

const wpSeed = wpSeedRaw as {
  settings: SiteSettingsMap;
  posts: Array<Omit<PostDTO, 'id'>>;
  pages: Array<Omit<PageDTO, 'id'>>;
  galleries: Array<Omit<GalleryDTO, 'id'>>;
  apps: Array<{ name: string; img: string; url: string }>;
  menus: MenuItemDTO[];
};

function getSeedSettings(): SiteSettingsMap {
  return { ...wpSeed.settings };
}

export function getMenuTree(): Array<MenuItemDTO & { children: MenuItemDTO[] }> {
  const items = (wpSeed.menus || []).filter((m) => m.label && m.label.trim().length > 0);
  const top = items.filter((m) => m.parent === '0');
  const byParent = new Map<string, MenuItemDTO[]>();
  for (const item of items) {
    if (item.parent !== '0') {
      const list = byParent.get(item.parent) || [];
      list.push(item);
      byParent.set(item.parent, list);
    }
  }
  const seen = new Set<string>();
  const result: Array<MenuItemDTO & { children: MenuItemDTO[] }> = [];
  for (const t of top) {
    const key = t.label.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push({
      ...t,
      children: byParent.get(t.id) || [],
    });
  }
  return result;
}

export async function getSiteSettings(): Promise<SiteSettingsMap> {
  const base = getSeedSettings();
  if (!process.env.DATABASE_URL) return base;
  try {
    const rows = await prisma.siteSetting.findMany();
    for (const r of rows) {
      base[r.key] = r.value;
    }
    return base;
  } catch {
    return base;
  }
}

export async function getPosts(options?: {
  category?: string;
  q?: string;
  limit?: number;
  includeDrafts?: boolean;
}): Promise<PostDTO[]> {
  const limit = options?.limit ?? 100;
  const cat = options?.category?.trim();
  const q = options?.q?.trim();

  if (process.env.DATABASE_URL) {
    try {
      const rows = await prisma.post.findMany({
        where: {
          ...(options?.includeDrafts ? {} : { status: 'published' }),
          ...(cat && cat !== 'Semua' ? { category: cat } : {}),
          ...(q
            ? {
                OR: [{ title: { contains: q } }, { excerpt: { contains: q } }],
              }
            : {}),
        },
        orderBy: { publishedAt: 'desc' },
        take: limit,
      });
      if (rows.length > 0 || options?.includeDrafts || cat || q) {
        return rows.map((r) => ({
          id: r.id,
          slug: r.slug,
          title: r.title,
          excerpt: r.excerpt,
          content: r.content,
          category: r.category,
          coverImage: r.coverImage,
          status: r.status,
          publishedAt: r.publishedAt.toISOString(),
        }));
      }
    } catch {
      // Fallback ke wp-seed.json saat lokal tanpa koneksi MariaDB
    }
  }

  let items = (wpSeed.posts || []).map((p, idx) => ({
    id: idx + 1,
    ...p,
  }));
  if (cat && cat !== 'Semua') {
    items = items.filter((i) => i.category.toLowerCase() === cat.toLowerCase());
  }
  if (q) {
    const lq = q.toLowerCase();
    items = items.filter(
      (i) => i.title.toLowerCase().includes(lq) || i.excerpt.toLowerCase().includes(lq)
    );
  }
  return items.slice(0, limit);
}

export async function getPostBySlug(slug: string): Promise<PostDTO | null> {
  if (process.env.DATABASE_URL) {
    try {
      const r = await prisma.post.findUnique({ where: { slug } });
      if (r) {
        return {
          id: r.id,
          slug: r.slug,
          title: r.title,
          excerpt: r.excerpt,
          content: r.content,
          category: r.category,
          coverImage: r.coverImage,
          status: r.status,
          publishedAt: r.publishedAt.toISOString(),
        };
      }
    } catch {
      // fallback below
    }
  }
  const idx = wpSeed.posts.findIndex((p) => p.slug === slug);
  if (idx === -1) return null;
  return { id: idx + 1, ...wpSeed.posts[idx] };
}

export async function getPageBySlug(slug: string): Promise<PageDTO | null> {
  if (process.env.DATABASE_URL) {
    try {
      const r = await prisma.page.findUnique({ where: { slug } });
      if (r) return { id: r.id, slug: r.slug, title: r.title, content: r.content };
    } catch {
      // fallback below
    }
  }
  const idx = wpSeed.pages.findIndex((p) => p.slug === slug);
  if (idx === -1) return null;
  return { id: idx + 1, ...wpSeed.pages[idx] };
}

export async function getGalleries(): Promise<GalleryDTO[]> {
  if (process.env.DATABASE_URL) {
    try {
      const rows = await prisma.galleryItem.findMany({
        orderBy: [{ sortOrder: 'asc' }, { id: 'desc' }],
      });
      if (rows.length > 0) return rows;
    } catch {
      // fallback below
    }
  }
  return (wpSeed.galleries || []).map((g, idx) => ({ id: idx + 1, ...g }));
}

export async function getAppShortcuts(): Promise<AppShortcutDTO[]> {
  if (process.env.DATABASE_URL) {
    try {
      const rows = await prisma.appShortcut.findMany({
        where: { isActive: true },
        orderBy: { sortOrder: 'asc' },
      });
      if (rows.length > 0) return rows;
    } catch {
      // fallback below
    }
  }
  return (wpSeed.apps || []).map((a, idx) => ({
    id: idx + 1,
    name: a.name,
    imageUrl: a.img,
    targetUrl: a.url,
    sortOrder: idx + 1,
  }));
}

export async function getHomeData() {
  const [settings, posts, galleries, apps] = await Promise.all([
    getSiteSettings(),
    getPosts({ limit: 8 }),
    getGalleries(),
    getAppShortcuts(),
  ]);

  let stats: StatSlide[] = [];
  try {
    stats = JSON.parse(settings.statsJson || '[]');
  } catch {
    stats = [];
  }

  return {
    settings,
    stats,
    posts,
    galleries,
    apps,
    menus: getMenuTree(),
  };
}
