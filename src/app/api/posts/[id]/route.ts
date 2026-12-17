import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { isLocalFallbackMode, readLocalStore, writeLocalStore } from '@/lib/localStore';
import {
  canApproveContent,
  canManageAchievementPosts,
  canManageGlobalAdmin,
  canManageUnit,
  canModerateItem,
  isOsisUnit,
  isScopedPembina,
  requireAdmin,
  resolvePostUnit,
} from '@/lib/auth';
import { getMaxArticlePhotos, isPostCategoryAllowed } from '@/lib/roles';
import { countArticlePhotos } from '@/lib/slideshow';
import { normalizePostCategory } from '@/lib/categories';
import { sanitizeRichHtml } from '@/lib/htmlSanitizer';
import { isAchievementCategory } from '@/lib/data';
import {
  isValidEventDateInput,
  parseEventDateInput,
  toDateInputValue,
} from '@/lib/eventDate';
import { parseUnits } from '@/lib/simak';
import { DEFAULT_POST_COVER_IMAGE, getPostCoverImage } from '@/lib/postDefaults';
import { serializePostSocialLinks } from '@/lib/postSocialLinks';

const DELETE_CONFIRM_TEXT = 'delete artikel';

type ReviewDecision = {
  reviewNote: string;
  reviewedBy: string;
  reviewedAt?: Date;
};

function decideReview(args: {
  isApprover: boolean;
  statusExplicit: boolean;
  status: string;
  bodyNote: unknown;
  noteProvided: boolean;
  existingNote: string;
  existingReviewedBy: string;
  reviewerName: string;
}): ReviewDecision | { error: string } {
  if (!args.isApprover) {
    return { reviewNote: '', reviewedBy: args.existingReviewedBy };
  }
  if (!args.statusExplicit) {
    return { reviewNote: args.existingNote, reviewedBy: args.existingReviewedBy };
  }
  if (args.status === 'rejected') {
    const note = (args.noteProvided ? String(args.bodyNote ?? '') : args.existingNote).trim();
    if (note.length < 5) {
      return { error: 'Catatan revisi untuk siswa wajib diisi minimal 5 karakter.' };
    }
    return { reviewNote: note, reviewedBy: args.reviewerName, reviewedAt: new Date() };
  }
  if (args.status === 'published') {
    return { reviewNote: '', reviewedBy: args.reviewerName, reviewedAt: new Date() };
  }
  const reviewNote = args.noteProvided ? String(args.bodyNote ?? '').trim() : args.existingNote;
  return { reviewNote, reviewedBy: args.existingReviewedBy };
}

async function readDeleteConfirmText(req: Request): Promise<string> {
  const header = req.headers.get('x-confirm-text');
  if (header) return header.toLowerCase();
  const raw = await req.text();
  if (!raw.trim()) return '';
  try {
    const body = JSON.parse(raw) as { confirmText?: unknown };
    return String(body.confirmText || '').toLowerCase();
  } catch {
    return '';
  }
}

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
    if (post.status !== 'published') {
      const admin = await requireAdmin();
      if (!admin) {
        return NextResponse.json({ error: 'Berita tidak ditemukan' }, { status: 404 });
      }
      if (!canApproveContent(admin.role)) {
        const postUnit = resolvePostUnit(post);
        const canAccess =
          post.authorId === admin.userId ||
          (Boolean(postUnit) &&
            canManageUnit(admin.role, admin.unit, postUnit, admin.externalRole));
        if (!canAccess) {
          return NextResponse.json({ error: 'Berita tidak ditemukan' }, { status: 404 });
        }
      }
    }
    return NextResponse.json({
      post: { ...post, coverImage: getPostCoverImage(post.coverImage) },
    });
  }

  const post = Number.isFinite(numId)
    ? await prisma.post.findUnique({ where: { id: numId } })
    : await prisma.post.findUnique({ where: { slug: id } });

  if (!post) {
    return NextResponse.json({ error: 'Berita tidak ditemukan' }, { status: 404 });
  }
  if (post.status !== 'published') {
    const admin = await requireAdmin();
    if (!admin) {
      return NextResponse.json({ error: 'Berita tidak ditemukan' }, { status: 404 });
    }
    if (!canApproveContent(admin.role)) {
      const postUnit = resolvePostUnit(post);
      const canAccess =
        post.authorId === admin.userId ||
        (Boolean(postUnit) &&
          canManageUnit(admin.role, admin.unit, postUnit, admin.externalRole));
      if (!canAccess) {
        return NextResponse.json({ error: 'Berita tidak ditemukan' }, { status: 404 });
      }
    }
  }
  return NextResponse.json({
    post: {
      ...post,
      coverImage: getPostCoverImage(post.coverImage),
      eventStartDate: post.eventStartDate ? post.eventStartDate.toISOString() : null,
      eventEndDate: post.eventEndDate ? post.eventEndDate.toISOString() : null,
      publishedAt: post.publishedAt.toISOString(),
    },
  });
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

    if (body.eventStartDate !== undefined && !isValidEventDateInput(body.eventStartDate)) {
      return NextResponse.json(
        { error: 'Format tanggal mulai kegiatan tidak valid' },
        { status: 400 }
      );
    }
    if (body.eventEndDate !== undefined && !isValidEventDateInput(body.eventEndDate)) {
      return NextResponse.json(
        { error: 'Format tanggal selesai kegiatan tidak valid' },
        { status: 400 }
      );
    }

    if (isLocalFallbackMode()) {
      const store = readLocalStore();
      const idx = store.posts.findIndex((p) => p.id === numId);
      if (idx === -1) {
        return NextResponse.json({ error: 'Berita tidak ditemukan' }, { status: 404 });
      }
      const existing = store.posts[idx];
      const existingUnit = resolvePostUnit(existing);
      const scopedPembina = isScopedPembina(admin.role, admin.unit, admin.externalRole);
      if (!isApprover) {
        if (existing.status === 'published') {
          return NextResponse.json(
            {
              error:
                'Konten yang sudah diterbitkan tidak dapat diedit siswa. Minta Admin Guru mengembalikan konten untuk revisi terlebih dahulu.',
            },
            { status: 403 }
          );
        }
        const canAccess =
          existing.authorId === admin.userId ||
          (Boolean(existingUnit) &&
            canManageUnit(admin.role, admin.unit, existingUnit, admin.externalRole));
        if (!canAccess) {
          return NextResponse.json(
            { error: 'Anda hanya dapat mengedit konten milik Anda atau unit ekstrakurikuler Anda' },
            { status: 403 }
          );
        }
      } else if (scopedPembina && !canModerateItem(admin, existing)) {
        return NextResponse.json(
          { error: 'Anda hanya dapat menyetujui atau mengubah konten dari ekstrakurikuler/OSIS binaan Anda' },
          { status: 403 }
        );
      }

      const requestedUnit = body.unit !== undefined ? String(body.unit).trim() : existingUnit;
      if (
        (!isApprover || scopedPembina) &&
        requestedUnit &&
        !canManageUnit(admin.role, admin.unit, requestedUnit, admin.externalRole)
      ) {
        return NextResponse.json(
          { error: 'Unit konten harus sesuai dengan unit organisasi/ekstrakurikuler Anda' },
          { status: 403 }
        );
      }

      const title = String(body.title || '').trim();
      const content = body.content !== undefined ? sanitizeRichHtml(body.content).trim() : '';
      const categoryExplicit = body.category !== undefined && String(body.category).trim().length > 0;
      const category = categoryExplicit
        ? normalizePostCategory(body.category)
        : normalizePostCategory(existing.category) || 'Berita';
      const categoryChanged =
        categoryExplicit &&
        category.toLowerCase() !== String(existing.category || '').trim().toLowerCase();
      if (categoryChanged || (!isApprover && categoryExplicit)) {
        const catCheck = isPostCategoryAllowed({
          role: admin.role,
          unit: admin.unit,
          externalRole: admin.externalRole,
          category,
        });
        if (!catCheck.ok) {
          return NextResponse.json({ error: catCheck.error }, { status: 403 });
        }
      }
      const finalLocalUnit = requestedUnit || existingUnit || parseUnits(admin.unit)[0] || '';
      if (isAchievementCategory(category) || isAchievementCategory(existing.category)) {
        if (!canManageAchievementPosts(admin.role, admin.unit, admin.externalRole)) {
          return NextResponse.json(
            { error: 'Artikel kategori Prestasi hanya dapat dikelola oleh Admin Sekolah atau OSIS.' },
            { status: 403 }
          );
        }
        if (
          !canManageGlobalAdmin(admin.role, admin.unit, admin.externalRole) &&
          !isOsisUnit(finalLocalUnit)
        ) {
          return NextResponse.json(
            { error: 'Untuk kategori Prestasi, unit konten harus OSIS.' },
            { status: 403 }
          );
        }
      }
      const coverImage = String(
        body.coverImage || existing.coverImage || DEFAULT_POST_COVER_IMAGE
      ).trim();
      const requestedStatus = String(body.status || '');
      const allowedStatuses = ['published', 'draft', 'pending', 'rejected'];
      const statusExplicit = allowedStatuses.includes(requestedStatus);
      const status = isApprover
        ? statusExplicit
          ? requestedStatus
          : existing.status
        : requestedStatus === 'draft'
          ? 'draft'
          : 'pending';

      const effectiveContent = content || existing.content;
      const maxPhotos = getMaxArticlePhotos(admin.role, admin.unit, admin.externalRole);
      if (maxPhotos !== null && content && !(isApprover && content === existing.content)) {
        const photoCount = countArticlePhotos(content);
        if (photoCount > maxPhotos) {
          return NextResponse.json(
            {
              error: `Maksimal ${maxPhotos} foto per artikel untuk akun ekstrakurikuler/kontributor (termasuk foto di dalam slideshow). Saat ini terdapat ${photoCount} foto.`,
            },
            { status: 400 }
          );
        }
      }
      const rawExcerpt = String(body.excerpt || '').trim();
      const plainText = effectiveContent.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
      const excerpt =
        rawExcerpt || plainText.slice(0, 175) + (plainText.length > 175 ? '...' : '');

      const review = decideReview({
        isApprover,
        statusExplicit,
        status,
        bodyNote: body.reviewNote,
        noteProvided: body.reviewNote !== undefined,
        existingNote: existing.reviewNote,
        existingReviewedBy: existing.reviewedBy,
        reviewerName: admin.name || admin.username,
      });
      if ('error' in review) {
        return NextResponse.json({ error: review.error }, { status: 400 });
      }
      const { reviewNote, reviewedBy, reviewedAt } = review;

      const nextStartDate =
        body.eventStartDate !== undefined
          ? parseEventDateInput(body.eventStartDate)
          : existing.eventStartDate
            ? parseEventDateInput(existing.eventStartDate)
            : null;
      let nextEndDate =
        body.eventEndDate !== undefined
          ? parseEventDateInput(body.eventEndDate)
          : existing.eventEndDate
            ? parseEventDateInput(existing.eventEndDate)
            : null;
      if (nextStartDate && nextEndDate && nextEndDate.getTime() < nextStartDate.getTime()) {
        return NextResponse.json(
          { error: 'Tanggal selesai kegiatan tidak boleh sebelum tanggal mulai.' },
          { status: 400 }
        );
      }
      if (
        nextStartDate &&
        nextEndDate &&
        toDateInputValue(nextStartDate) === toDateInputValue(nextEndDate)
      ) {
        nextEndDate = null;
      }

      const hasSocialLinksUpdate =
        body.socialLinks !== undefined || body.socialLinksJson !== undefined;
      const nextSocialLinksJson = hasSocialLinksUpdate
        ? serializePostSocialLinks(
            body.socialLinks !== undefined ? body.socialLinks : body.socialLinksJson
          )
        : existing.socialLinksJson || '';

      const updated = {
        ...existing,
        ...(title ? { title } : {}),
        ...(content ? { content } : {}),
        excerpt,
        category,
        coverImage,
        status,
        unit: finalLocalUnit,
        socialLinksJson: nextSocialLinksJson,
        reviewNote,
        reviewedBy,
        ...(reviewedAt ? { reviewedAt: reviewedAt.toISOString() } : {}),
        eventStartDate: nextStartDate ? nextStartDate.toISOString() : null,
        eventEndDate: nextEndDate ? nextEndDate.toISOString() : null,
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

    const existingUnit = resolvePostUnit(existing);
    const scopedPembina = isScopedPembina(admin.role, admin.unit, admin.externalRole);
    if (!isApprover) {
      if (existing.status === 'published') {
        return NextResponse.json(
          {
            error:
              'Konten yang sudah diterbitkan tidak dapat diedit siswa. Minta Admin Guru mengembalikan konten untuk revisi terlebih dahulu.',
          },
          { status: 403 }
        );
      }
      const canAccess =
        existing.authorId === admin.userId ||
        (Boolean(existingUnit) &&
          canManageUnit(admin.role, admin.unit, existingUnit, admin.externalRole));
      if (!canAccess) {
        return NextResponse.json(
          { error: 'Anda hanya dapat mengedit konten milik Anda atau unit ekstrakurikuler Anda' },
          { status: 403 }
        );
      }
    } else if (scopedPembina && !canModerateItem(admin, existing)) {
      return NextResponse.json(
        { error: 'Anda hanya dapat menyetujui atau mengubah konten dari ekstrakurikuler/OSIS binaan Anda' },
        { status: 403 }
      );
    }

    const requestedUnit =
      body.unit !== undefined ? String(body.unit).trim() : existingUnit;
    if (
      (!isApprover || scopedPembina) &&
      requestedUnit &&
      !canManageUnit(admin.role, admin.unit, requestedUnit, admin.externalRole)
    ) {
      return NextResponse.json(
        { error: 'Unit konten harus sesuai dengan unit organisasi/ekstrakurikuler Anda' },
        { status: 403 }
      );
    }
    const finalUnit = requestedUnit || existingUnit || parseUnits(admin.unit)[0] || '';

    const title = String(body.title || '').trim();
    const content = body.content !== undefined ? sanitizeRichHtml(body.content).trim() : '';
    const categoryExplicit = body.category !== undefined && String(body.category).trim().length > 0;
    const category = categoryExplicit
      ? normalizePostCategory(body.category)
      : normalizePostCategory(existing.category) || 'Berita';
    const categoryChanged =
      categoryExplicit &&
      category.toLowerCase() !== String(existing.category || '').trim().toLowerCase();
    if (categoryChanged || (!isApprover && categoryExplicit)) {
      const catCheck = isPostCategoryAllowed({
        role: admin.role,
        unit: admin.unit,
        externalRole: admin.externalRole,
        category,
      });
      if (!catCheck.ok) {
        return NextResponse.json({ error: catCheck.error }, { status: 403 });
      }
    }
    if (isAchievementCategory(category) || isAchievementCategory(existing.category)) {
      if (!canManageAchievementPosts(admin.role, admin.unit, admin.externalRole)) {
        return NextResponse.json(
          { error: 'Artikel kategori Prestasi hanya dapat dikelola oleh Admin Sekolah atau OSIS.' },
          { status: 403 }
        );
      }
      if (
        !canManageGlobalAdmin(admin.role, admin.unit, admin.externalRole) &&
        !isOsisUnit(finalUnit)
      ) {
        return NextResponse.json(
          { error: 'Untuk kategori Prestasi, unit konten harus OSIS.' },
          { status: 403 }
        );
      }
    }
    const coverImage = String(
      body.coverImage || existing.coverImage || DEFAULT_POST_COVER_IMAGE
    ).trim();
    const requestedStatus = String(body.status || '');
    const allowedStatuses = ['published', 'draft', 'pending', 'rejected'];
    const statusExplicit = allowedStatuses.includes(requestedStatus);
    const status = isApprover
      ? statusExplicit
        ? requestedStatus
        : existing.status
      : requestedStatus === 'draft'
        ? 'draft'
        : 'pending';

    const effectiveContent = content || existing.content;
    const maxPhotos = getMaxArticlePhotos(admin.role, admin.unit, admin.externalRole);
    if (maxPhotos !== null && content && !(isApprover && content === existing.content)) {
      const photoCount = countArticlePhotos(content);
      if (photoCount > maxPhotos) {
        return NextResponse.json(
          {
            error: `Maksimal ${maxPhotos} foto per artikel untuk akun ekstrakurikuler/kontributor (termasuk foto di dalam slideshow). Saat ini terdapat ${photoCount} foto.`,
          },
          { status: 400 }
        );
      }
    }
    const rawExcerpt = String(body.excerpt || '').trim();
    const plainText = effectiveContent.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    const excerpt =
      rawExcerpt || plainText.slice(0, 175) + (plainText.length > 175 ? '...' : '');

    const review = decideReview({
      isApprover,
      statusExplicit,
      status,
      bodyNote: body.reviewNote,
      noteProvided: body.reviewNote !== undefined,
      existingNote: existing.reviewNote,
      existingReviewedBy: existing.reviewedBy,
      reviewerName: admin.name || admin.username,
    });
    if ('error' in review) {
      return NextResponse.json({ error: review.error }, { status: 400 });
    }
    const { reviewNote, reviewedBy, reviewedAt } = review;

    const nextStartDate =
      body.eventStartDate !== undefined
        ? parseEventDateInput(body.eventStartDate)
        : existing.eventStartDate;
    let nextEndDate =
      body.eventEndDate !== undefined
        ? parseEventDateInput(body.eventEndDate)
        : existing.eventEndDate;
    if (nextStartDate && nextEndDate && nextEndDate.getTime() < nextStartDate.getTime()) {
      return NextResponse.json(
        { error: 'Tanggal selesai kegiatan tidak boleh sebelum tanggal mulai.' },
        { status: 400 }
      );
    }
    if (
      nextStartDate &&
      nextEndDate &&
      toDateInputValue(nextStartDate) === toDateInputValue(nextEndDate)
    ) {
      nextEndDate = null;
    }

    const hasSocialLinksUpdate =
      body.socialLinks !== undefined || body.socialLinksJson !== undefined;
    const nextSocialLinksJson = hasSocialLinksUpdate
      ? serializePostSocialLinks(
          body.socialLinks !== undefined ? body.socialLinks : body.socialLinksJson
        )
      : undefined;

    const post = await prisma.post.update({
      where: { id: numId },
      data: {
        ...(title ? { title } : {}),
        ...(content ? { content } : {}),
        excerpt,
        category,
        coverImage,
        status,
        unit: finalUnit,
        ...(nextSocialLinksJson !== undefined ? { socialLinksJson: nextSocialLinksJson } : {}),
        reviewNote,
        reviewedBy,
        ...(reviewedAt ? { reviewedAt } : {}),
        ...(body.eventStartDate !== undefined ? { eventStartDate: nextStartDate } : {}),
        ...(body.eventEndDate !== undefined ||
        (nextEndDate === null && existing.eventEndDate !== null)
          ? { eventEndDate: nextEndDate }
          : {}),
        ...(isApprover && status === 'published' && existing.status !== 'published'
          ? { publishedAt: new Date() }
          : {}),
      },
    });

    return NextResponse.json({
      post: {
        ...post,
        eventStartDate: post.eventStartDate ? post.eventStartDate.toISOString() : null,
        eventEndDate: post.eventEndDate ? post.eventEndDate.toISOString() : null,
        publishedAt: post.publishedAt.toISOString(),
      },
    });
  } catch (err) {
    console.error('Update post error:', err);
    return NextResponse.json({ error: 'Gagal memperbarui berita' }, { status: 500 });
  }
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  return PUT(req, context);
}

export async function DELETE(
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
    if (canApproveContent(admin.role)) {
      const confirmText = await readDeleteConfirmText(req);
      if (confirmText !== DELETE_CONFIRM_TEXT) {
        return NextResponse.json(
          { error: 'Hapus permanen wajib mengetik persis: delete artikel' },
          { status: 400 }
        );
      }
    }

    if (isLocalFallbackMode()) {
      const store = readLocalStore();
      const existing = store.posts.find((p) => p.id === numId);
      if (!existing) {
        return NextResponse.json({ error: 'Berita tidak ditemukan' }, { status: 404 });
      }
      if (!canApproveContent(admin.role)) {
        if (existing.status === 'published') {
          return NextResponse.json(
            { error: 'Konten yang sudah diterbitkan tidak dapat dihapus oleh siswa.' },
            { status: 403 }
          );
        }
        const existingUnit = resolvePostUnit(existing);
        const canAccess =
          existing.authorId === admin.userId ||
          (Boolean(existingUnit) &&
            canManageUnit(admin.role, admin.unit, existingUnit, admin.externalRole));
        if (!canAccess) {
          return NextResponse.json(
            {
              error:
                'Kontributor siswa hanya dapat menghapus konten belum tayang milik sendiri atau unit ekstrakurikuler Anda',
            },
            { status: 403 }
          );
        }
      } else if (
        isScopedPembina(admin.role, admin.unit, admin.externalRole) &&
        !canModerateItem(admin, existing)
      ) {
        return NextResponse.json(
          { error: 'Anda hanya dapat menghapus konten dari ekstrakurikuler/OSIS binaan Anda' },
          { status: 403 }
        );
      }
      if (
        isAchievementCategory(existing.category) &&
        !canManageAchievementPosts(admin.role, admin.unit, admin.externalRole)
      ) {
        return NextResponse.json(
          { error: 'Artikel kategori Prestasi hanya dapat dihapus oleh Admin Sekolah atau OSIS.' },
          { status: 403 }
        );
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
      if (existing.status === 'published') {
        return NextResponse.json(
          { error: 'Konten yang sudah diterbitkan tidak dapat dihapus oleh siswa.' },
          { status: 403 }
        );
      }
      const existingUnit = resolvePostUnit(existing);
      const canAccess =
        existing.authorId === admin.userId ||
        (Boolean(existingUnit) &&
          canManageUnit(admin.role, admin.unit, existingUnit, admin.externalRole));
      if (!canAccess) {
        return NextResponse.json(
          {
            error:
              'Kontributor siswa hanya dapat menghapus konten belum tayang milik sendiri atau unit ekstrakurikuler Anda',
          },
          { status: 403 }
        );
      }
    } else if (
      isScopedPembina(admin.role, admin.unit, admin.externalRole) &&
      !canModerateItem(admin, existing)
    ) {
      return NextResponse.json(
        { error: 'Anda hanya dapat menghapus konten dari ekstrakurikuler/OSIS binaan Anda' },
        { status: 403 }
      );
    }

    if (
      isAchievementCategory(existing.category) &&
      !canManageAchievementPosts(admin.role, admin.unit, admin.externalRole)
    ) {
      return NextResponse.json(
        { error: 'Artikel kategori Prestasi hanya dapat dihapus oleh Admin Sekolah atau OSIS.' },
        { status: 403 }
      );
    }

    await prisma.post.delete({ where: { id: numId } });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: 'Gagal menghapus berita' }, { status: 500 });
  }
}
