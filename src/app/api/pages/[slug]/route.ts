import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/prisma';
import { canManageEditorialAndOrgs, requireAdmin } from '@/lib/auth';
import { getPageBySlug, SPECIAL_PAGE_SLUGS } from '@/lib/data';
import { isLocalFallbackMode, readLocalStore, writeLocalStore } from '@/lib/localStore';
import { sanitizeRichHtml } from '@/lib/htmlSanitizer';

const BLOCKED_PARENT_SLUGS = new Set([
  'profil',
  'kurikulum',
  'kesiswaan',
  'sarpras',
  'humas',
]);

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (!canManageEditorialAndOrgs(admin.role, admin.unit, admin.externalRole)) {
    return NextResponse.json(
      { error: 'Hanya Admin yang dapat mengakses halaman navigasi' },
      { status: 403 }
    );
  }

  const { slug } = await params;
  const page = await getPageBySlug(slug);
  if (!page) {
    return NextResponse.json({ error: 'Halaman tidak ditemukan' }, { status: 404 });
  }

  return NextResponse.json({ page });
}

export async function PUT(
  req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (!canManageEditorialAndOrgs(admin.role, admin.unit, admin.externalRole)) {
    return NextResponse.json(
      { error: 'Hanya Admin yang dapat mengedit halaman navigasi' },
      { status: 403 }
    );
  }

  const { slug } = await params;
  const cleanSlug = String(slug || '').trim().toLowerCase();
  if (!cleanSlug || !/^[a-z0-9-]+$/.test(cleanSlug) || BLOCKED_PARENT_SLUGS.has(cleanSlug)) {
    return NextResponse.json({ error: 'Slug halaman tidak valid' }, { status: 400 });
  }

  try {
    const body = await req.json();
    const title = String(body.title || '').trim();
    const content = sanitizeRichHtml(body.content ?? '');

    if (!title) {
      return NextResponse.json({ error: 'Judul halaman wajib diisi' }, { status: 400 });
    }

    if (isLocalFallbackMode()) {
      const store = readLocalStore();
      store.pages = store.pages || {};
      store.pages[cleanSlug] = {
        title,
        content,
        updatedAt: new Date().toISOString(),
      };
      writeLocalStore(store);
      revalidatePath(`/halaman/${cleanSlug}`);
      return NextResponse.json({
        page: { slug: cleanSlug, title, content },
      });
    }

    const updated = await prisma.page.upsert({
      where: { slug: cleanSlug },
      update: { title, content },
      create: { slug: cleanSlug, title, content },
    });

    revalidatePath(`/halaman/${cleanSlug}`);
    return NextResponse.json({ page: updated });
  } catch (err) {
    console.error('[api/pages/[slug]] PUT error:', err);
    return NextResponse.json({ error: 'Gagal menyimpan perubahan halaman' }, { status: 500 });
  }
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (!canManageEditorialAndOrgs(admin.role, admin.unit, admin.externalRole)) {
    return NextResponse.json(
      { error: 'Hanya Admin yang dapat menghapus halaman navigasi' },
      { status: 403 }
    );
  }

  const { slug } = await params;
  const cleanSlug = String(slug || '').trim().toLowerCase();
  if (!cleanSlug || SPECIAL_PAGE_SLUGS.has(cleanSlug)) {
    return NextResponse.json(
      { error: 'Halaman bawaan sistem tidak dapat dihapus dari database' },
      { status: 400 }
    );
  }

  try {
    if (isLocalFallbackMode()) {
      const store = readLocalStore();
      if (store.pages && store.pages[cleanSlug]) {
        delete store.pages[cleanSlug];
        writeLocalStore(store);
      }
      revalidatePath(`/halaman/${cleanSlug}`);
      return NextResponse.json({ ok: true });
    }

    await prisma.page.deleteMany({ where: { slug: cleanSlug } });
    revalidatePath(`/halaman/${cleanSlug}`);
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('[api/pages/[slug]] DELETE error:', err);
    return NextResponse.json({ error: 'Gagal menghapus halaman' }, { status: 500 });
  }
}
