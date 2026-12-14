import wpSeedRaw from '@/data/wp-seed.json';
import { isAchievementCategory } from './categories';
import { comparePostsByEventDate } from './eventDate';
import { isLocalFallbackMode, readLocalStore } from './localStore';
import { prisma } from './prisma';
import { getPostCoverImage } from './postDefaults';

export { isAchievementCategory };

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
  eventStartDate?: string | null;
  eventEndDate?: string | null;
  publishedAt: string;
  authorId?: number | null;
  authorName?: string;
  reviewedBy?: string;
  reviewNote?: string;
  reviewedAt?: string | null;
  createdAt?: string;
  unit?: string;
  isCurated?: boolean;
  socialLinksJson?: string;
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
  year: number;
  eventDate: string;
  status: string;
  authorId?: number | null;
  authorName?: string;
  reviewedBy?: string;
  reviewNote?: string;
  sortOrder: number;
  unit?: string;
  postId?: number | null;
  postSlug?: string | null;
  postTitle?: string | null;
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

export type MenuTreeNode = MenuItemDTO & { children: MenuItemDTO[] };

export const SPECIAL_PAGE_SLUGS = new Set([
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

export type SiteSettingsMap = Record<string, string>;

const wpSeed = wpSeedRaw as {
  settings: SiteSettingsMap;
  posts: Array<Omit<PostDTO, 'id'>>;
  pages: Array<Omit<PageDTO, 'id'>>;
  galleries: Array<{
    album: string;
    title: string;
    imageUrl: string;
    sortOrder: number;
    year?: number;
    eventDate?: string;
    status?: string;
  }>;
  apps: Array<{ name: string; img: string; url: string }>;
  menus: MenuItemDTO[];
};

function getSeedSettings(): SiteSettingsMap {
  return { ...wpSeed.settings };
}

export function normalizeMenuTree(raw: unknown): MenuTreeNode[] {
  if (!Array.isArray(raw)) return [];
  const result: MenuTreeNode[] = [];
  raw.forEach((entry, pIdx) => {
    if (!entry || typeof entry !== 'object') return;
    const obj = entry as Record<string, unknown>;
    const label = String(obj.label || '').trim();
    if (!label) return;
    const id = String(obj.id || `p-${pIdx + 1}`).trim();
    const href = String(obj.href || '#').trim() || '#';
    const rawChildren = Array.isArray(obj.children) ? obj.children : [];
    const children: MenuItemDTO[] = [];
    rawChildren.forEach((child, cIdx) => {
      if (!child || typeof child !== 'object') return;
      const cObj = child as Record<string, unknown>;
      const cLabel = String(cObj.label || '').trim();
      if (!cLabel) return;
      children.push({
        id: String(cObj.id || `${id}-c-${cIdx + 1}`).trim(),
        parent: id,
        label: cLabel,
        href: String(cObj.href || '#').trim() || '#',
        order: cIdx + 1,
      });
    });
    result.push({
      id,
      parent: '0',
      label,
      href,
      order: pIdx + 1,
      children,
    });
  });
  return result;
}

export function getSeedMenuTree(): MenuTreeNode[] {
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
  const result: MenuTreeNode[] = [];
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

export function getMenuTree(navMenuJson?: string | null): MenuTreeNode[] {
  if (navMenuJson && navMenuJson.trim()) {
    try {
      const parsed = JSON.parse(navMenuJson);
      const normalized = normalizeMenuTree(parsed);
      if (normalized.length > 0) {
        return normalized;
      }
    } catch {
      // fallback to seed menu
    }
  }
  return getSeedMenuTree();
}

export async function getSiteSettings(): Promise<SiteSettingsMap> {
  const base = getSeedSettings();
  if (isLocalFallbackMode()) {
    return { ...base, ...readLocalStore().settings };
  }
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

function stripWpNoise(html: string): string {
  if (!html) return '';
  return html
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<cite[\s\S]*?<\/cite>/gi, ' ')
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/<blockquote[^>]*instagram\.com[\s\S]*?<\/blockquote>/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\/\*[\s\S]*?\*\//g, ' ')
    .replace(/@charset[^;]*;/gi, ' ')
    .replace(/[.#][a-zA-Z0-9_-]+[^{]{0,120}\{[^}]*\}/g, ' ')
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&quot;|&#8220;|&ldquo;|&#8221;|&rdquo;/gi, '"')
    .replace(/&#8217;|&rsquo;/gi, "'")
    .replace(/&#8211;|&ndash;|&#8212;|&mdash;/gi, '-')
    .replace(/&hellip;/gi, '...')
    .replace(/\b(?:Download|Linktree|View this post on Instagram)\b/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function formatCleanPostExcerpt(
  rawExcerpt: string,
  rawContent: string,
  title: string
): string {
  const e1 = stripWpNoise(rawExcerpt);
  const isBad = (s: string) =>
    !s || s.length < 25 || /elementor|@charset|\{[^}]*:/i.test(s);
  let chosen = !isBad(e1) ? e1 : stripWpNoise(rawContent);
  if (isBad(chosen)) {
    chosen = `Informasi resmi, publikasi kegiatan, dan lampiran dokumen terkait ${title} di SMA Negeri 1 Gianyar.`;
  }
  return chosen.length > 155
    ? chosen.slice(0, 152).replace(/\s+\S*$/, '') + '…'
    : chosen;
}

export async function getPosts(options?: {
  category?: string;
  categoryContains?: string;
  excludeCategory?: string;
  q?: string;
  limit?: number;
  includeDrafts?: boolean;
}): Promise<PostDTO[]> {
  const limit = options?.limit ?? 100;
  const cat = options?.category?.trim();
  const catContains = options?.categoryContains?.trim();
  const excludeCat = options?.excludeCategory?.trim();
  const q = options?.q?.trim();

  if (process.env.DATABASE_URL) {
    try {
      const rows = await prisma.post.findMany({
        where: {
          ...(options?.includeDrafts ? {} : { status: 'published' }),
          ...(cat && cat !== 'Semua' ? { category: cat } : {}),
          ...(catContains && (!cat || cat === 'Semua')
            ? { category: { contains: catContains } }
            : {}),
          ...(excludeCat ? { NOT: { category: { contains: excludeCat } } } : {}),
          ...(q
            ? {
                OR: [{ title: { contains: q } }, { excerpt: { contains: q } }],
              }
            : {}),
        },
        orderBy: [{ eventStartDate: 'desc' }, { publishedAt: 'desc' }],
        take: Math.max(limit * 3, 500),
      });
      if (rows.length > 0 || options?.includeDrafts || cat || catContains || excludeCat || q) {
        const mapped: PostDTO[] = rows.map((r) => ({
          id: r.id,
          slug: r.slug,
          title: r.title,
          excerpt: options?.includeDrafts
            ? r.excerpt
            : formatCleanPostExcerpt(r.excerpt, r.content, r.title),
          content: r.content,
          category: r.category,
          coverImage: getPostCoverImage(r.coverImage),
          status: r.status,
          eventStartDate: r.eventStartDate ? r.eventStartDate.toISOString() : null,
          eventEndDate: r.eventEndDate ? r.eventEndDate.toISOString() : null,
          publishedAt: r.publishedAt.toISOString(),
          authorId: r.authorId,
          authorName: r.authorName,
          reviewedBy: r.reviewedBy,
          reviewNote: r.reviewNote,
          reviewedAt: r.reviewedAt ? r.reviewedAt.toISOString() : null,
          createdAt: r.createdAt.toISOString(),
          unit: (r as typeof r & { unit?: string }).unit || '',
          isCurated: Boolean((r as typeof r & { isCurated?: boolean }).isCurated),
          socialLinksJson: String((r as typeof r & { socialLinksJson?: string }).socialLinksJson || ''),
        }));
        mapped.sort(comparePostsByEventDate);
        return mapped.slice(0, limit);
      }
    } catch {
      // Fallback ke store lokal jika MariaDB gagal
    }
  }

  let items = readLocalStore().posts.map((p) => ({
    id: p.id,
    slug: p.slug,
    title: p.title,
    excerpt: options?.includeDrafts
      ? p.excerpt
      : formatCleanPostExcerpt(p.excerpt, p.content, p.title),
    content: p.content,
    category: p.category,
    coverImage: getPostCoverImage(p.coverImage),
    status: p.status,
    eventStartDate: p.eventStartDate ?? null,
    eventEndDate: p.eventEndDate ?? null,
    publishedAt: p.publishedAt,
    authorId: p.authorId,
    authorName: p.authorName,
    reviewedBy: p.reviewedBy,
    reviewNote: p.reviewNote,
    reviewedAt: p.reviewedAt ?? null,
    createdAt: p.createdAt,
    unit: p.unit,
    isCurated: Boolean((p as typeof p & { isCurated?: boolean }).isCurated),
    socialLinksJson: String((p as typeof p & { socialLinksJson?: string }).socialLinksJson || ''),
  }));
  if (!options?.includeDrafts) {
    items = items.filter((i) => i.status === 'published');
  }
  items.sort(comparePostsByEventDate);
  if (cat && cat !== 'Semua') {
    items = items.filter((i) => i.category.toLowerCase() === cat.toLowerCase());
  }
  if (catContains && (!cat || cat === 'Semua')) {
    const lcc = catContains.toLowerCase();
    items = items.filter((i) => i.category.toLowerCase().includes(lcc));
  }
  if (excludeCat) {
    const lec = excludeCat.toLowerCase();
    items = items.filter((i) => !i.category.toLowerCase().includes(lec));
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
          coverImage: getPostCoverImage(r.coverImage),
          status: r.status,
          eventStartDate: r.eventStartDate ? r.eventStartDate.toISOString() : null,
          eventEndDate: r.eventEndDate ? r.eventEndDate.toISOString() : null,
          publishedAt: r.publishedAt.toISOString(),
          authorId: r.authorId,
          authorName: r.authorName,
          reviewedBy: r.reviewedBy,
          reviewNote: r.reviewNote,
          reviewedAt: r.reviewedAt ? r.reviewedAt.toISOString() : null,
          createdAt: r.createdAt.toISOString(),
          unit: (r as typeof r & { unit?: string }).unit || '',
          isCurated: Boolean((r as typeof r & { isCurated?: boolean }).isCurated),
          socialLinksJson: String((r as typeof r & { socialLinksJson?: string }).socialLinksJson || ''),
        };
      }
    } catch {
      // fallback below
    }
  }
  const found = readLocalStore().posts.find((p) => p.slug === slug);
  if (!found) return null;
  return { ...found };
}

export interface NavigationPageDTO {
  slug: string;
  group: string;
  menuLabel: string;
  title: string;
  content: string;
  isSpecialStructure: boolean;
}

export async function getPageBySlug(slug: string): Promise<PageDTO | null> {
  if (process.env.DATABASE_URL) {
    try {
      const r = await prisma.page.findUnique({ where: { slug } });
      if (r) return { id: r.id, slug: r.slug, title: r.title, content: r.content };
    } catch {
      // fallback below
    }
  } else {
    const localOverride = readLocalStore().pages?.[slug];
    if (localOverride) {
      return {
        id: 0,
        slug,
        title: localOverride.title,
        content: localOverride.content,
      };
    }
  }
  const idx = wpSeed.pages.findIndex((p) => p.slug === slug);
  if (idx === -1) return null;
  return { id: idx + 1, ...wpSeed.pages[idx] };
}

export async function getNavigationPages(): Promise<NavigationPageDTO[]> {
  const settings = await getSiteSettings();
  const menus = getMenuTree(settings.navMenuJson);
  const seen = new Set<string>();
  const entries: Array<{ slug: string; group: string; menuLabel: string }> = [];

  for (const parent of menus) {
    if (parent.href.startsWith('/halaman/')) {
      const pSlug = parent.href.replace('/halaman/', '').replace(/\/+$/, '').trim();
      if (pSlug && !seen.has(pSlug)) {
        seen.add(pSlug);
        entries.push({
          slug: pSlug,
          group: parent.label,
          menuLabel: parent.label,
        });
      }
    }
    for (const child of parent.children) {
      if (!child.href.startsWith('/halaman/')) continue;
      const slug = child.href.replace('/halaman/', '').replace(/\/+$/, '').trim();
      if (!slug || seen.has(slug)) continue;
      seen.add(slug);
      entries.push({
        slug,
        group: parent.label,
        menuLabel: child.label,
      });
    }
  }

  let dbPagesMap = new Map<string, { title: string; content: string }>();
  if (process.env.DATABASE_URL) {
    try {
      const rows = await prisma.page.findMany({
        where: { slug: { in: entries.map((e) => e.slug) } },
        select: { slug: true, title: true, content: true },
      });
      dbPagesMap = new Map(rows.map((r) => [r.slug, { title: r.title, content: r.content }]));
    } catch {
      // fallback below
    }
  } else {
    const localPages = readLocalStore().pages || {};
    for (const [slug, val] of Object.entries(localPages)) {
      dbPagesMap.set(slug, { title: val.title, content: val.content });
    }
  }

  const seedMap = new Map(wpSeed.pages.map((p) => [p.slug, p]));

  return entries.map((entry) => {
    const fromDb = dbPagesMap.get(entry.slug);
    const fromSeed = seedMap.get(entry.slug);
    return {
      slug: entry.slug,
      group: entry.group,
      menuLabel: entry.menuLabel,
      title: fromDb?.title || fromSeed?.title || entry.menuLabel,
      content: fromDb?.content ?? fromSeed?.content ?? '',
      isSpecialStructure: entry.slug === 'struktur-organisasi',
    };
  });
}

export function inferGalleryYear(imageUrl: string, fallbackYear?: number): number {
  if (
    typeof fallbackYear === 'number' &&
    Number.isFinite(fallbackYear) &&
    fallbackYear >= 2000 &&
    fallbackYear <= 2100
  ) {
    return Math.round(fallbackYear);
  }
  const match = imageUrl.match(/\/uploads\/(20\d{2})\//);
  if (match) return Number(match[1]);
  return new Date().getFullYear();
}

export async function getGalleries(options?: {
  includeUnpublished?: boolean;
  postId?: number;
}): Promise<GalleryDTO[]> {
  const excludeSimakAchievementPhotos = !options?.includeUnpublished && !options?.postId;

  if (process.env.DATABASE_URL) {
    try {
      const rows = await prisma.galleryItem.findMany({
        where: {
          ...(options?.includeUnpublished ? {} : { status: 'published' }),
          ...(options?.postId ? { postId: options.postId } : {}),
          ...(excludeSimakAchievementPhotos
            ? { NOT: { album: 'Prestasi Siswa', authorName: 'SIMAK DOSMAN' } }
            : {}),
        },
        include: {
          post: {
            select: {
              id: true,
              slug: true,
              title: true,
              status: true,
            },
          },
        },
        orderBy: [{ year: 'desc' }, { sortOrder: 'asc' }, { id: 'desc' }],
      });
      if (rows.length > 0 || options?.includeUnpublished || options?.postId) {
        return rows.map((g) => ({
          id: g.id,
          album: g.album,
          title: g.title,
          imageUrl: g.imageUrl,
          year: inferGalleryYear(g.imageUrl, g.year),
          eventDate: g.eventDate.toISOString(),
          status: g.status,
          authorId: g.authorId,
          authorName: g.authorName,
          reviewedBy: g.reviewedBy,
          reviewNote: g.reviewNote,
          sortOrder: g.sortOrder,
          unit: (g as typeof g & { unit?: string }).unit || '',
          postId: g.postId ?? null,
          postSlug:
            g.post && (g.post.status === 'published' || options?.includeUnpublished)
              ? g.post.slug
              : null,
          postTitle: g.post?.title ?? null,
        }));
      }
    } catch {
      // fallback below
    }
  }
  const store = readLocalStore();
  const postById = new Map(store.posts.map((p) => [p.id, p]));
  let localGalleries = store.galleries.map((g) => {
    const linked = g.postId ? postById.get(g.postId) : undefined;
    return {
      ...g,
      year: inferGalleryYear(g.imageUrl, g.year),
      postId: g.postId ?? null,
      postSlug:
        linked && (linked.status === 'published' || options?.includeUnpublished)
          ? linked.slug
          : null,
      postTitle: linked?.title ?? null,
    };
  });
  if (!options?.includeUnpublished) {
    localGalleries = localGalleries.filter((g) => g.status === 'published');
  }
  if (excludeSimakAchievementPhotos) {
    localGalleries = localGalleries.filter(
      (g) => !(g.album === 'Prestasi Siswa' && g.authorName === 'SIMAK DOSMAN')
    );
  }
  if (options?.postId) {
    localGalleries = localGalleries.filter((g) => g.postId === options.postId);
  }
  localGalleries.sort((a, b) => {
    if (b.year !== a.year) return b.year - a.year;
    if (a.sortOrder !== b.sortOrder) return a.sortOrder - b.sortOrder;
    return b.id - a.id;
  });
  return localGalleries;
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
  const [settings, nonAchievementPosts, achievementPosts, galleries, apps, schoolFacts] =
    await Promise.all([
      getSiteSettings(),
      getPosts({ excludeCategory: 'Prestasi', limit: 8 }),
      getPosts({ categoryContains: 'Prestasi', limit: 8 }),
      getGalleries(),
      getAppShortcuts(),
      (async () => {
        if (process.env.DATABASE_URL) {
          try {
            const [staffCount, extraCount, achievementCount] = await Promise.all([
              prisma.staffProfile.count({ where: { status: 'aktif' } }),
              prisma.extracurricularItem.count({ where: { isActive: true } }),
              prisma.post.count({
                where: { status: 'published', category: { contains: 'Prestasi' } },
              }),
            ]);
            return { staffCount, extraCount, achievementCount };
          } catch {
            // fallback below
          }
        }
        return { staffCount: 100, extraCount: 48, achievementCount: 49 };
      })(),
    ]);
  const posts =
    nonAchievementPosts.length > 0 ? nonAchievementPosts : await getPosts({ limit: 8 });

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
    achievementPosts,
    galleries,
    apps,
    schoolFacts,
    menus: getMenuTree(settings.navMenuJson),
  };
}
