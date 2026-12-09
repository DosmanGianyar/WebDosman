import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { isLocalFallbackMode, readLocalStore, writeLocalStore } from '@/lib/localStore';
import { canApproveContent, canManageUnit, requireAdmin, type SessionPayload } from '@/lib/auth';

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
  if (!isApprover && !canManageUnit(admin.role, admin.unit, (existing as typeof existing & { unit?: string }).unit)) {
    return {
      error: 'Anda hanya dapat mengelola konten unit ekstrakurikuler Anda sendiri',
      status: 403,
    };
  }
  if (!isApprover && (existing.authorId !== admin.userId || existing.status === 'published')) {
    return {
      error: 'Hanya Admin Guru yang dapat memoderasi atau mengubah foto yang sudah tayang',
      status: 403,
    };
  }

  const title = body.title !== undefined ? String(body.title).trim() : existing.title;
  const album = body.album !== undefined ? String(body.album).trim() : existing.album;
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
      const updated = {
        ...store.galleries[idx],
        ...result.data,
        eventDate: result.data.eventDate.toISOString(),
      };
      store.galleries[idx] = updated;
      writeLocalStore(store);
      return NextResponse.json({ item: updated });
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
      data: result.data,
    });

    return NextResponse.json({
      item: {
        ...item,
        eventDate: item.eventDate.toISOString(),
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
      if (!canManageUnit(admin.role, admin.unit, (existing as typeof existing & { unit?: string }).unit)) {
        return NextResponse.json(
          { error: 'Anda hanya dapat mengelola konten unit ekstrakurikuler Anda sendiri' },
          { status: 403 }
        );
      }
    }

    await prisma.galleryItem.delete({ where: { id: numId } });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: 'Gagal menghapus item galeri' }, { status: 500 });
  }
}
