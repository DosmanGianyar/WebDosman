import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { isLocalFallbackMode, readLocalStore, writeLocalStore } from '@/lib/localStore';
import {
  canApproveContent,
  canManageUnit,
  isScopedPembina,
  normalizeRole,
  requireAdmin,
  resolvePostUnit,
} from '@/lib/auth';
import { getGalleries } from '@/lib/data';

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const includeUnpublished = searchParams.get('all') === '1' && Boolean(await requireAdmin());
  const rawPostId = searchParams.get('postId');
  const parsedPostId = rawPostId ? Number(rawPostId) : undefined;
  const postId =
    parsedPostId !== undefined && Number.isInteger(parsedPostId) && parsedPostId > 0
      ? parsedPostId
      : undefined;
  const galleries = await getGalleries({ includeUnpublished, postId });
  return NextResponse.json({ galleries });
}

export async function POST(req: Request) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const album = String(body.album || 'TGM').trim();
    let title = String(body.title || '').trim();
    const sortOrder = Number(body.sortOrder || 0);
    const rawYear = Number(body.year || new Date().getFullYear());
    const year =
      Number.isFinite(rawYear) && rawYear >= 2000 && rawYear <= 2100
        ? Math.round(rawYear)
        : new Date().getFullYear();

    const rawUrls: string[] = Array.isArray(body.imageUrls)
      ? body.imageUrls.map((u: unknown) => String(u || '').trim()).filter(Boolean)
      : [];
    const singleUrl = String(body.imageUrl || '').trim();
    const urls = rawUrls.length > 0 ? rawUrls : singleUrl ? [singleUrl] : [];

    const rawPostId = body.postId;
    let parsedPostId: number | null = null;
    if (rawPostId !== undefined && rawPostId !== null && String(rawPostId).trim() !== '') {
      const candidate = Number(rawPostId);
      if (!Number.isInteger(candidate) || candidate < 1) {
        return NextResponse.json({ error: 'ID artikel tujuan tidak valid' }, { status: 400 });
      }
      parsedPostId = candidate;
    }

    const isApprover = canApproveContent(admin.role);
    if (!isApprover && parsedPostId === null) {
      return NextResponse.json(
        {
          error:
            'Siswa wajib membuat dan menautkan minimal 1 artikel kegiatan terlebih dahulu sebelum mengajukan foto galeri.',
        },
        { status: 400 }
      );
    }
    if (!isApprover && urls.length > 25) {
      return NextResponse.json(
        { error: 'Maksimal 25 foto per pengiriman dokumentasi' },
        { status: 400 }
      );
    }

    const role = normalizeRole(admin.role);
    const scopedPembina = isScopedPembina(admin.role, admin.unit, admin.externalRole);
    const unit =
      role === 'kontributor_siswa' || scopedPembina
        ? album
        : String(body.unit || '').trim();
    if (
      (role === 'kontributor_siswa' || scopedPembina) &&
      !canManageUnit(admin.role, admin.unit, album, admin.externalRole)
    ) {
      return NextResponse.json(
        {
          error: scopedPembina
            ? 'Anda hanya dapat mengunggah galeri untuk unit ekstrakurikuler/OSIS binaan Anda'
            : 'Galeri kontributor harus memakai unit organisasi/ekstrakurikuler Anda sendiri',
        },
        { status: 403 }
      );
    }

    let linkedPost: { id: number; slug: string; title: string; status: string } | null = null;
    if (parsedPostId !== null) {
      if (isLocalFallbackMode()) {
        const store = readLocalStore();
        const found = store.posts.find((p) => p.id === parsedPostId);
        if (!found) {
          return NextResponse.json({ error: 'Artikel tujuan tidak ditemukan' }, { status: 404 });
        }
        const postUnit = resolvePostUnit(found);
        if (
          (!isApprover || scopedPembina) &&
          found.authorId !== admin.userId &&
          (!postUnit || !canManageUnit(admin.role, admin.unit, postUnit, admin.externalRole))
        ) {
          return NextResponse.json(
            { error: 'Anda hanya dapat menautkan foto ke artikel milik Anda atau unit binaan Anda' },
            { status: 403 }
          );
        }
        linkedPost = { id: found.id, slug: found.slug, title: found.title, status: found.status };
      } else {
        const found = await prisma.post.findUnique({
          where: { id: parsedPostId },
          select: { id: true, slug: true, title: true, status: true, authorId: true, authorName: true, unit: true },
        });
        if (!found) {
          return NextResponse.json({ error: 'Artikel tujuan tidak ditemukan' }, { status: 404 });
        }
        const postUnit = resolvePostUnit(found);
        if (
          (!isApprover || scopedPembina) &&
          found.authorId !== admin.userId &&
          (!postUnit || !canManageUnit(admin.role, admin.unit, postUnit, admin.externalRole))
        ) {
          return NextResponse.json(
            { error: 'Anda hanya dapat menautkan foto ke artikel milik Anda atau unit binaan Anda' },
            { status: 403 }
          );
        }
        linkedPost = { id: found.id, slug: found.slug, title: found.title, status: found.status };
      }
    }

    if (!title && linkedPost) {
      title = linkedPost.title;
    }

    if (!title || urls.length === 0) {
      return NextResponse.json(
        { error: 'Judul kegiatan dan minimal 1 foto wajib diisi' },
        { status: 400 }
      );
    }

    const authorLabel =
      (role === 'kontributor_siswa' || scopedPembina) && unit
        ? `${admin.name} (${unit})`
        : admin.name || admin.username;

    const status = isApprover
      ? body.status === 'pending'
        ? 'pending'
        : 'published'
      : 'pending';
    const reviewedBy = isApprover && status === 'published' ? admin.name || admin.username : '';
    const eventDate = new Date(Date.UTC(year, new Date().getUTCMonth(), new Date().getUTCDate()));

    if (isLocalFallbackMode()) {
      const store = readLocalStore();
      const now = new Date().toISOString();
      const created = urls.map((url, idx) => ({
        id: store.nextIds.gallery++,
        album,
        title: urls.length > 1 ? `${title} (${idx + 1})` : title,
        imageUrl: url,
        year,
        eventDate: eventDate.toISOString(),
        status,
        authorId: admin.userId,
        authorName: authorLabel,
        reviewedBy,
        reviewNote: '',
        sortOrder: sortOrder + idx,
        createdAt: now,
        unit,
        postId: linkedPost ? linkedPost.id : null,
      }));
      store.galleries = [...created, ...store.galleries];
      writeLocalStore(store);
      const createdWithMeta = created.map((item) => ({
        ...item,
        postSlug: linkedPost && linkedPost.status === 'published' ? linkedPost.slug : null,
        postTitle: linkedPost ? linkedPost.title : null,
      }));
      return NextResponse.json({ items: createdWithMeta, item: createdWithMeta[0] }, { status: 201 });
    }

    const items = await prisma.$transaction(
      urls.map((url, idx) =>
        prisma.galleryItem.create({
          data: {
            album,
            title: urls.length > 1 ? `${title} (${idx + 1})` : title,
            imageUrl: url,
            year,
            eventDate,
            status,
            authorId: admin.userId,
            authorName: authorLabel,
            reviewedBy,
            reviewNote: '',
            sortOrder: sortOrder + idx,
            unit,
            postId: linkedPost ? linkedPost.id : null,
          },
        })
      )
    );

    const mapped = items.map((g) => ({
      ...g,
      eventDate: g.eventDate.toISOString(),
      postId: g.postId ?? null,
      postSlug: linkedPost && linkedPost.status === 'published' ? linkedPost.slug : null,
      postTitle: linkedPost ? linkedPost.title : null,
    }));

    return NextResponse.json({ items: mapped, item: mapped[0] }, { status: 201 });
  } catch (err) {
    console.error('Create gallery error:', err);
    return NextResponse.json({ error: 'Gagal menambah galeri' }, { status: 500 });
  }
}
