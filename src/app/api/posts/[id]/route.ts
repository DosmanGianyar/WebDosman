import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { isLocalFallbackMode, readLocalStore, writeLocalStore } from '@/lib/localStore';
import { canApproveContent, canManageUnit, requireAdmin } from '@/lib/auth';

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const numId = Number(id);

  if (isLocalFallbackMode()) {
    const store = readLocalStore();
    const post = Number.isFinite(numId)
      ? store.posts.find((p) => p.id === numId)
      : store.posts.find((p) => p.slug === id);
    if (!post) {
      return NextResponse.json({ error: 'Berita tidak ditemukan' }, { status: 404 });
    }
    return NextResponse.json({ post });
  }

  const post = Number.isFinite(numId)
    ? await prisma.post.findUnique({ where: { id: numId } })
    : await prisma.post.findUnique({ where: { slug: id } });

  if (!post) {
    return NextResponse.json({ error: 'Berita tidak ditemukan' }, { status: 404 });
  }
  return NextResponse.json({ post });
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
    const body = await req.json();
    const isApprover = canApproveContent(admin.role);

    if (isLocalFallbackMode()) {
      const store = readLocalStore();
      const idx = store.posts.findIndex((p) => p.id === numId);
      if (idx === -1) {
        return NextResponse.json({ error: 'Berita tidak ditemukan' }, { status: 404 });
      }
      const existing = store.posts[idx];
      if (!isApprover) {
        if (existing.authorId !== admin.userId) {
          return NextResponse.json(
            { error: 'Anda hanya dapat mengedit kiriman Anda sendiri' },
            { status: 403 }
          );
        }
        if (existing.status === 'published') {
          return NextResponse.json(
            { error: 'Berita yang sudah tayang hanya dapat diubah oleh Admin Guru' },
            { status: 403 }
          );
        }
      }

      if (!canManageUnit(admin.role, admin.unit, (existing as typeof existing & { unit?: string }).unit)) {
        return NextResponse.json(
          { error: 'Anda hanya dapat mengelola konten unit ekstrakurikuler Anda sendiri' },
          { status: 403 }
        );
      }

      const requestedUnit = body.unit !== undefined ? String(body.unit).trim() : existing.unit || '';
      if (!isApprover && requestedUnit && !canManageUnit(admin.role, admin.unit, requestedUnit)) {
        return NextResponse.json(
          { error: 'Unit berita harus sesuai dengan unit organisasi/ekstrakurikuler Anda' },
          { status: 403 }
        );
      }

      const title = String(body.title || '').trim();
      const content = String(body.content || '').trim();
      const category = String(body.category || existing.category || 'Berita').trim();
      const coverImage = String(
        body.coverImage || existing.coverImage || '/uploads/2025/06/SMAN-1-GIANYAR-2-scaled.png'
      ).trim();
      const requestedStatus = String(body.status || '');
      const status = isApprover
        ? ['published', 'draft', 'pending', 'rejected'].includes(requestedStatus)
          ? requestedStatus
          : existing.status
        : requestedStatus === 'draft'
          ? 'draft'
          : 'pending';

      const effectiveContent = content || existing.content;
      const rawExcerpt = String(body.excerpt || '').trim();
      const plainText = effectiveContent.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
      const excerpt =
        rawExcerpt || plainText.slice(0, 175) + (plainText.length > 175 ? '...' : '');

      const reviewNote = isApprover
        ? body.reviewNote !== undefined
          ? String(body.reviewNote).trim()
          : existing.reviewNote
        : '';

      const reviewedBy = isApprover
        ? status === 'published' || status === 'rejected'
          ? admin.name || admin.username
          : existing.reviewedBy
        : existing.reviewedBy;

      const updated = {
        ...existing,
        ...(title ? { title } : {}),
        ...(content ? { content } : {}),
        excerpt,
        category,
        coverImage,
        status,
        unit: requestedUnit || existing.unit || '',
        reviewNote,
        reviewedBy,
        publishedAt:
          isApprover && status === 'published' && existing.status !== 'published'
            ? new Date().toISOString()
            : existing.publishedAt,
        updatedAt: new Date().toISOString(),
      };
      store.posts[idx] = updated;
      writeLocalStore(store);
      return NextResponse.json({ post: updated });
    }

    const existing = await prisma.post.findUnique({ where: { id: numId } });
    if (!existing) {
      return NextResponse.json({ error: 'Berita tidak ditemukan' }, { status: 404 });
    }

    if (!isApprover) {
      if (existing.authorId !== admin.userId) {
        return NextResponse.json(
          { error: 'Anda hanya dapat mengedit kiriman Anda sendiri' },
          { status: 403 }
        );
      }
      if (existing.status === 'published') {
        return NextResponse.json(
          { error: 'Berita yang sudah tayang hanya dapat diubah oleh Admin Guru' },
          { status: 403 }
        );
      }
    }

    if (!canManageUnit(admin.role, admin.unit, (existing as typeof existing & { unit?: string }).unit)) {
      return NextResponse.json(
        { error: 'Anda hanya dapat mengelola konten unit ekstrakurikuler Anda sendiri' },
        { status: 403 }
      );
    }

    const requestedUnit =
      body.unit !== undefined
        ? String(body.unit).trim()
        : (existing as typeof existing & { unit?: string }).unit || '';
    if (!isApprover && requestedUnit && !canManageUnit(admin.role, admin.unit, requestedUnit)) {
      return NextResponse.json(
        { error: 'Unit berita harus sesuai dengan unit organisasi/ekstrakurikuler Anda' },
        { status: 403 }
      );
    }

    const title = String(body.title || '').trim();
    const content = String(body.content || '').trim();
    const category = String(body.category || existing.category || 'Berita').trim();
    const coverImage = String(
      body.coverImage || existing.coverImage || '/uploads/2025/06/SMAN-1-GIANYAR-2-scaled.png'
    ).trim();
    const requestedStatus = String(body.status || '');
    const status = isApprover
      ? ['published', 'draft', 'pending', 'rejected'].includes(requestedStatus)
        ? requestedStatus
        : existing.status
      : requestedStatus === 'draft'
        ? 'draft'
        : 'pending';

    const effectiveContent = content || existing.content;
    const rawExcerpt = String(body.excerpt || '').trim();
    const plainText = effectiveContent.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    const excerpt =
      rawExcerpt || plainText.slice(0, 175) + (plainText.length > 175 ? '...' : '');

    const reviewNote = isApprover
      ? body.reviewNote !== undefined
        ? String(body.reviewNote).trim()
        : existing.reviewNote
      : '';

    const reviewedBy = isApprover
      ? status === 'published' || status === 'rejected'
        ? admin.name || admin.username
        : existing.reviewedBy
      : existing.reviewedBy;

    const post = await prisma.post.update({
      where: { id: numId },
      data: {
        ...(title ? { title } : {}),
        ...(content ? { content } : {}),
        excerpt,
        category,
        coverImage,
        status,
        unit: requestedUnit,
        reviewNote,
        reviewedBy,
        ...(isApprover && status === 'published' && existing.status !== 'published'
          ? { publishedAt: new Date() }
          : {}),
      },
    });

    return NextResponse.json({
      post: {
        ...post,
        publishedAt: post.publishedAt.toISOString(),
      },
    });
  } catch (err) {
    console.error('Update post error:', err);
    return NextResponse.json({ error: 'Gagal memperbarui berita' }, { status: 500 });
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
      const existing = store.posts.find((p) => p.id === numId);
      if (!existing) {
        return NextResponse.json({ error: 'Berita tidak ditemukan' }, { status: 404 });
      }
      if (!canApproveContent(admin.role)) {
        if (existing.authorId !== admin.userId || existing.status === 'published') {
          return NextResponse.json(
            {
              error:
                'Kontributor siswa hanya dapat menghapus draf atau antrean miliknya yang belum tayang',
            },
            { status: 403 }
          );
        }
      }
      store.posts = store.posts.filter((p) => p.id !== numId);
      writeLocalStore(store);
      return NextResponse.json({ ok: true });
    }

    const existing = await prisma.post.findUnique({ where: { id: numId } });
    if (!existing) {
      return NextResponse.json({ error: 'Berita tidak ditemukan' }, { status: 404 });
    }
    if (!canApproveContent(admin.role)) {
      if (existing.authorId !== admin.userId || existing.status === 'published') {
        return NextResponse.json(
          {
            error:
              'Kontributor siswa hanya dapat menghapus draf atau antrean miliknya yang belum tayang',
          },
          { status: 403 }
        );
      }
    }

    if (!canManageUnit(admin.role, admin.unit, (existing as typeof existing & { unit?: string }).unit)) {
      return NextResponse.json(
        { error: 'Anda hanya dapat mengelola konten unit ekstrakurikuler Anda sendiri' },
        { status: 403 }
      );
    }

    await prisma.post.delete({ where: { id: numId } });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: 'Gagal menghapus berita' }, { status: 500 });
  }
}
