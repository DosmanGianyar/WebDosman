import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { isLocalFallbackMode, readLocalStore, writeLocalStore } from '@/lib/localStore';
import { canApproveContent, canManageUnit, normalizeRole, requireAdmin } from '@/lib/auth';
import { getGalleries } from '@/lib/data';

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const includeUnpublished = searchParams.get('all') === '1' && Boolean(await requireAdmin());
  const galleries = await getGalleries({ includeUnpublished });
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
    const title = String(body.title || '').trim();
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

    if (!title || urls.length === 0) {
      return NextResponse.json(
        { error: 'Judul kegiatan dan minimal 1 foto wajib diisi' },
        { status: 400 }
      );
    }

    const isApprover = canApproveContent(admin.role);
    if (!isApprover && urls.length > 6) {
      return NextResponse.json(
        { error: 'Maksimal 6 foto per pengiriman dokumentasi' },
        { status: 400 }
      );
    }

    const role = normalizeRole(admin.role);
    const unit = role === 'kontributor_siswa' ? album : String(body.unit || '').trim();
    if (role === 'kontributor_siswa' && !canManageUnit(admin.role, admin.unit, album)) {
      return NextResponse.json(
        { error: 'Galeri kontributor harus memakai unit organisasi/ekstrakurikuler Anda sendiri' },
        { status: 403 }
      );
    }

    const authorLabel =
      role === 'kontributor_siswa' && unit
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
      }));
      store.galleries = [...created, ...store.galleries];
      writeLocalStore(store);
      return NextResponse.json({ items: created, item: created[0] }, { status: 201 });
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
          },
        })
      )
    );

    const mapped = items.map((g) => ({
      ...g,
      eventDate: g.eventDate.toISOString(),
    }));

    return NextResponse.json({ items: mapped, item: mapped[0] }, { status: 201 });
  } catch (err) {
    console.error('Create gallery error:', err);
    return NextResponse.json({ error: 'Gagal menambah galeri' }, { status: 500 });
  }
}
