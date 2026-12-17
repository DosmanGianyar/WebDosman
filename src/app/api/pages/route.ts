import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/prisma';
import { canManageEditorialAndOrgs, requireAdmin } from '@/lib/auth';
import { getMenuTree, getNavigationPages, getSiteSettings } from '@/lib/data';
import { isLocalFallbackMode, readLocalStore, writeLocalStore } from '@/lib/localStore';
import { sanitizeRichHtml } from '@/lib/htmlSanitizer';

const BLOCKED_SLUGS = new Set(['profil', 'kurikulum', 'kesiswaan', 'sarpras', 'humas']);

function slugify(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (!canManageEditorialAndOrgs(admin.role, admin.unit, admin.externalRole)) {
    return NextResponse.json(
      { error: 'Hanya Admin yang dapat mengakses dan mengedit halaman navigasi' },
      { status: 403 }
    );
  }

  const [pages, settings] = await Promise.all([getNavigationPages(), getSiteSettings()]);
  const menus = getMenuTree(settings.navMenuJson);
  return NextResponse.json({ pages, menus });
}

export async function POST(req: Request) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (!canManageEditorialAndOrgs(admin.role, admin.unit, admin.externalRole)) {
    return NextResponse.json(
      { error: 'Hanya Admin yang dapat membuat halaman navigasi baru' },
      { status: 403 }
    );
  }

  try {
    const body = await req.json();
    const title = String(body.title || '').trim();
    const rawSlug = String(body.slug || '').trim();
    const content = sanitizeRichHtml(body.content ?? '<p></p>');

    if (!title) {
      return NextResponse.json({ error: 'Judul halaman wajib diisi' }, { status: 400 });
    }

    const baseSlug = slugify(rawSlug || title);
    if (!baseSlug || BLOCKED_SLUGS.has(baseSlug)) {
      return NextResponse.json(
        { error: 'Slug halaman tidak valid atau menggunakan kata yang dipesan sistem' },
        { status: 400 }
      );
    }

    if (isLocalFallbackMode()) {
      const store = readLocalStore();
      store.pages = store.pages || {};
      let candidate = baseSlug;
      let counter = 2;
      while (store.pages[candidate] || BLOCKED_SLUGS.has(candidate)) {
        candidate = `${baseSlug}-${counter}`;
        counter += 1;
      }
      store.pages[candidate] = {
        title,
        content,
        updatedAt: new Date().toISOString(),
      };
      writeLocalStore(store);
      revalidatePath(`/halaman/${candidate}`);
      return NextResponse.json(
        { page: { slug: candidate, title, content } },
        { status: 201 }
      );
    }

    let candidate = baseSlug;
    let counter = 2;
    while (
      BLOCKED_SLUGS.has(candidate) ||
      (await prisma.page.findUnique({ where: { slug: candidate }, select: { id: true } }))
    ) {
      candidate = `${baseSlug}-${counter}`;
      counter += 1;
    }

    const created = await prisma.page.create({
      data: {
        slug: candidate,
        title,
        content,
      },
    });

    revalidatePath(`/halaman/${created.slug}`);
    return NextResponse.json({ page: created }, { status: 201 });
  } catch (err) {
    console.error('[api/pages] POST error:', err);
    return NextResponse.json({ error: 'Gagal membuat halaman baru' }, { status: 500 });
  }
}
