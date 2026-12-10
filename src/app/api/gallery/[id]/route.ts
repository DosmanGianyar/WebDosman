import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { isLocalFallbackMode, readLocalStore, writeLocalStore } from '@/lib/localStore';
import {
  canApproveContent,
  canManageUnit,
  canModerateItem,
  isScopedPembina,
  requireAdmin,
  resolvePostUnit,
  type SessionPayload,
} from '@/lib/auth';

interface GalleryExisting {
  title: string;
  album: string;
  imageUrl: string;
  year: number;
  eventDate: Date | string;
  sortOrder: number;
  status: string;
  reviewNote: string;
  reviewedBy: string;
  authorId: number | null;
  unit?: string;
  postId?: number | null;
}

type UpdateResult =
  | { error: string; status: number }
  | {
      data: {
        title: string;
        album: string;
        imageUrl: string;
        year: number;
        eventDate: Date;
        sortOrder: number;
        status: string;
        reviewNote: string;
        reviewedBy: string;
      };
    };

function isValidImageUrl(url: string): boolean {
  return /^(\/uploads\/|\/images\/|https?:\/\/)/i.test(url);
}

/** Hitung data pembaruan dengan aturan hak akses yang sama untuk Prisma maupun store lokal. */
function computeUpdate(
  existing: GalleryExisting,
  body: Record<string, unknown>,
  admin: SessionPayload
): UpdateResult {
  const isApprover = canApproveContent(admin.role);
  const scopedPembina = isScopedPembina(admin.role, admin.unit, admin.externalRole);
  const existingUnit = resolvePostUnit(existing) || existing.album;
  if (!isApprover && !canManageUnit(admin.role, admin.unit, existingUnit, admin.externalRole)) {
    return {
      error: 'Anda hanya dapat mengelola konten unit ekstrakurikuler Anda sendiri',
      status: 403,
    };
  }
  if (!isApprover && (existing.authorId !== admin.userId || existing.status === 'published')) {
    return {
      error: 'Hanya Admin Guru atau Pembina yang dapat memoderasi atau mengubah foto yang sudah tayang',
      status: 403,
    };
  }
  if (scopedPembina && !canModerateItem(admin, existing)) {
    return {
      error: 'Anda hanya dapat menyetujui atau mengubah foto dari ekstrakurikuler/OSIS binaan Anda',
      status: 403,
    };
  }

  const title = body.title !== undefined ? String(body.title).trim() : existing.title;
  const album = body.album !== undefined ? String(body.album).trim() : existing.album;
  if (scopedPembina && album && !canManageUnit(admin.role, admin.unit, album, admin.externalRole)) {
    return {
      error: 'Album galeri harus sesuai dengan unit ekstrakurikuler/OSIS binaan Anda',
      status: 403,
    };
  }
  if (!title) return { error: 'Judul / nama foto tidak boleh kosong', status: 400 };

  let imageUrl = existing.imageUrl;
  if (body.imageUrl !== undefined) {
    const next = String(body.imageUrl).trim();
    if (!next || !isValidImageUrl(next)) {
      return { error: 'Alamat foto tidak valid (gunakan unggahan atau URL https://)', status: 400 };
    }
    imageUrl = next;
  }

  let eventDate = new Date(existing.eventDate);
  let derivedYear: number | null = null;
  if (body.eventDate !== undefined && String(body.eventDate).trim()) {
    const parsed = new Date(String(body.eventDate));
    if (Number.isNaN(parsed.getTime())) {
      return { error: 'Tanggal kegiatan tidak valid', status: 400 };
    }
    eventDate = parsed;
    derivedYear = parsed.getUTCFullYear();
  }

  const rawYear =
    body.year !== undefined ? Number(body.year) : derivedYear !== null ? derivedYear : existing.year;
  const year =
    Number.isFinite(rawYear) && rawYear >= 2000 && rawYear <= 2100
      ? Math.round(rawYear)
      : existing.year;

  const rawOrder = body.sortOrder !== undefined ? Number(body.sortOrder) : existing.sortOrder;
  const sortOrder = Number.isFinite(rawOrder) ? Math.round(rawOrder) : existing.sortOrder;

  const requestedStatus = String(body.status || '');
  const status = isApprover
    ? ['published', 'pending', 'rejected'].includes(requestedStatus)
      ? requestedStatus
      : existing.status
    : 'pending';

  const reviewNote = isApprover
    ? body.reviewNote !== undefined
      ? String(body.reviewNote).trim()
      : status === 'published'
      ? ''
      : existing.reviewNote
    : '';

  const reviewedBy = isApprover
    ? status === 'published' || status === 'rejected'
      ? admin.name || admin.username
      : existing.reviewedBy
    : existing.reviewedBy;

  return {
    data: { title, album, imageUrl, year, eventDate, sortOrder, status, reviewNote, reviewedBy },
  };
}

export async function PUT(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id } = await context.params;
  const numId = Number(id);
  if (!Number.isFinite(numId)) {
    return NextResponse.json({ error: 'ID tidak valid' }, { status: 400 });
  }

  try {
    const body = (await req.json()) as Record<string, unknown>;
    const isApprover = canApproveContent(admin.role);
    const scopedPembina = isScopedPembina(admin.role, admin.unit, admin.externalRole);

    let resolvedPostUpdate:
      | { defined: false }
      | { defined: true; postId: number | null; postSlug: string | null; postTitle: string | null } = {
      defined: false,
    };

    if (body.postId !== undefined) {
      if (body.postId === null || String(body.postId).trim() === '') {
        resolvedPostUpdate = { defined: true, postId: null, postSlug: null, postTitle: null };
      } else {
        const candidateId = Number(body.postId);
        if (!Number.isInteger(candidateId) || candidateId < 1) {
          return NextResponse.json({ error: 'ID artikel tujuan tidak valid' }, { status: 400 });
        }
        if (isLocalFallbackMode()) {
          const found = readLocalStore().posts.find((p) => p.id === candidateId);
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
          resolvedPostUpdate = {
            defined: true,
            postId: found.id,
            postSlug: found.status === 'published' ? found.slug : null,
            postTitle: found.title,
          };
        } else {
          const found = await prisma.post.findUnique({
            where: { id: candidateId },
            select: {
              id: true,
              slug: true,
              title: true,
              status: true,
              authorId: true,
              authorName: true,
              unit: true,
            },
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
          resolvedPostUpdate = {
            defined: true,
            postId: found.id,
            postSlug: found.status === 'published' ? found.slug : null,
            postTitle: found.title,
          };
        }
      }
    }

    if (isLocalFallbackMode()) {
      const store = readLocalStore();
      const idx = store.galleries.findIndex((g) => g.id === numId);
      if (idx === -1) {
        return NextResponse.json({ error: 'Foto tidak ditemukan' }, { status: 404 });
      }
      const result = computeUpdate(store.galleries[idx], body, admin);
      if ('error' in result) {
        return NextResponse.json({ error: result.error }, { status: result.status });
      }
      const nextPostId = resolvedPostUpdate.defined
        ? resolvedPostUpdate.postId
        : (store.galleries[idx].postId ?? null);
      const linkedLocalPost = nextPostId ? store.posts.find((p) => p.id === nextPostId) : undefined;
      const updated = {
        ...store.galleries[idx],
        ...result.data,
        postId: nextPostId,
        eventDate: result.data.eventDate.toISOString(),
      };
      store.galleries[idx] = updated;
      writeLocalStore(store);
      return NextResponse.json({
        item: {
          ...updated,
          postSlug:
            linkedLocalPost && linkedLocalPost.status === 'published'
              ? linkedLocalPost.slug
              : null,
          postTitle: linkedLocalPost ? linkedLocalPost.title : null,
        },
      });
    }

    const existing = await prisma.galleryItem.findUnique({ where: { id: numId } });
    if (!existing) {
      return NextResponse.json({ error: 'Foto tidak ditemukan' }, { status: 404 });
    }
    const result = computeUpdate(existing, body, admin);
    if ('error' in result) {
      return NextResponse.json({ error: result.error }, { status: result.status });
    }

    const item = await prisma.galleryItem.update({
      where: { id: numId },
      data: {
        ...result.data,
        ...(resolvedPostUpdate.defined ? { postId: resolvedPostUpdate.postId } : {}),
      },
      include: {
        post: {
          select: { id: true, slug: true, title: true, status: true },
        },
      },
    });

    return NextResponse.json({
      item: {
        ...item,
        eventDate: item.eventDate.toISOString(),
        postId: item.postId ?? null,
        postSlug: item.post && item.post.status === 'published' ? item.post.slug : null,
        postTitle: item.post?.title ?? null,
      },
    });
  } catch (err) {
    console.error('Update gallery error:', err);
    return NextResponse.json({ error: 'Gagal memperbarui item galeri' }, { status: 500 });
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const { id } = await context.params;
  const numId = Number(id);
  if (!Number.isFinite(numId)) {
    return NextResponse.json({ error: 'ID tidak valid' }, { status: 400 });
  }

  try {
    if (isLocalFallbackMode()) {
      const store = readLocalStore();
      const existing = store.galleries.find((g) => g.id === numId);
      if (!existing) {
        return NextResponse.json({ error: 'Foto tidak ditemukan' }, { status: 404 });
      }
      if (!canApproveContent(admin.role)) {
        if (existing.authorId !== admin.userId || existing.status === 'published') {
          return NextResponse.json(
            { error: 'Kontributor siswa hanya dapat menghapus foto antrean miliknya sendiri' },
            { status: 403 }
          );
        }
      } else if (
        isScopedPembina(admin.role, admin.unit, admin.externalRole) &&
        !canModerateItem(admin, existing)
      ) {
        return NextResponse.json(
          { error: 'Anda hanya dapat menghapus foto dari ekstrakurikuler/OSIS binaan Anda' },
          { status: 403 }
        );
      }
      store.galleries = store.galleries.filter((g) => g.id !== numId);
      writeLocalStore(store);
      return NextResponse.json({ ok: true });
    }

    const existing = await prisma.galleryItem.findUnique({ where: { id: numId } });
    if (!existing) {
      return NextResponse.json({ error: 'Foto tidak ditemukan' }, { status: 404 });
    }
    if (!canApproveContent(admin.role)) {
      if (existing.authorId !== admin.userId || existing.status === 'published') {
        return NextResponse.json(
          { error: 'Kontributor siswa hanya dapat menghapus foto antrean miliknya sendiri' },
          { status: 403 }
        );
      }
      if (
        !canManageUnit(
          admin.role,
          admin.unit,
          (existing as typeof existing & { unit?: string }).unit || existing.album,
          admin.externalRole
        )
      ) {
        return NextResponse.json(
          { error: 'Anda hanya dapat mengelola konten unit ekstrakurikuler Anda sendiri' },
          { status: 403 }
        );
      }
    } else if (
      isScopedPembina(admin.role, admin.unit, admin.externalRole) &&
      !canModerateItem(admin, existing)
    ) {
      return NextResponse.json(
        { error: 'Anda hanya dapat menghapus foto dari ekstrakurikuler/OSIS binaan Anda' },
        { status: 403 }
      );
    }

    await prisma.galleryItem.delete({ where: { id: numId } });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: 'Gagal menghapus item galeri' }, { status: 500 });
  }
}
