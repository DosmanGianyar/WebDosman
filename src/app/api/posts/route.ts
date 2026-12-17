import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { isLocalFallbackMode, readLocalStore, writeLocalStore } from '@/lib/localStore';
import {
  canApproveContent,
  canManageAchievementPosts,
  canManageGlobalAdmin,
  canManageUnit,
  isOsisUnit,
  isScopedPembina,
  normalizeRole,
  requireAdmin,
} from '@/lib/auth';
import {
  canModerateAllContent,
  getMaxArticlePhotos,
  isOsisOrMpkUnit,
  isPostCategoryAllowed,
} from '@/lib/roles';
import { countArticlePhotos } from '@/lib/slideshow';
import { normalizePostCategory } from '@/lib/categories';
import { sanitizeRichHtml } from '@/lib/htmlSanitizer';
import {
  getTodayDateInput,
  isValidEventDateInput,
  parseEventDateInput,
  toDateInputValue,
} from '@/lib/eventDate';
import { parseUnits } from '@/lib/simak';
import { getPosts, isAchievementCategory } from '@/lib/data';
import { DEFAULT_POST_COVER_IMAGE } from '@/lib/postDefaults';
import { serializePostSocialLinks } from '@/lib/postSocialLinks';

function slugify(input: string): string {
  return input
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const category = searchParams.get('category') || undefined;
  const q = searchParams.get('q') || undefined;
  const limit = Number(searchParams.get('limit') || '50');
  const includeDrafts = searchParams.get('all') === '1' && Boolean(await requireAdmin());

  const posts = await getPosts({
    category,
    q,
    limit: Number.isFinite(limit) ? Math.min(limit, 200) : 50,
    includeDrafts,
  });
  return NextResponse.json({ posts });
}

export async function POST(req: Request) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const title = String(body.title || '').trim();
    const content = sanitizeRichHtml(body.content).trim();
    const defaultCategory = canModerateAllContent(admin.role, admin.unit, admin.externalRole)
      ? 'Berita'
      : isOsisOrMpkUnit(admin.unit)
        ? 'OSIS'
        : 'Ekstrakurikuler';
    const category = normalizePostCategory(body.category) || defaultCategory;
    const catCheck = isPostCategoryAllowed({
      role: admin.role,
      unit: admin.unit,
      externalRole: admin.externalRole,
      category,
    });
    if (!catCheck.ok) {
      return NextResponse.json({ error: catCheck.error }, { status: 403 });
    }
    const coverImage = String(
      body.coverImage || DEFAULT_POST_COVER_IMAGE
    ).trim();
    const isApprover = canApproveContent(admin.role);
    const requestedStatus = String(body.status || '');
    const status = isApprover
      ? ['published', 'draft', 'pending', 'rejected'].includes(requestedStatus)
        ? requestedStatus
        : 'published'
      : requestedStatus === 'draft'
        ? 'draft'
        : 'pending';
    const rawExcerpt = String(body.excerpt || '').trim();
    const socialLinksJson = serializePostSocialLinks(
      body.socialLinks !== undefined ? body.socialLinks : body.socialLinksJson
    );

    if (!title || !content) {
      return NextResponse.json({ error: 'Judul dan isi berita wajib diisi' }, { status: 400 });
    }

    const maxPhotos = getMaxArticlePhotos(admin.role, admin.unit, admin.externalRole);
    if (maxPhotos !== null) {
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

    const baseSlug = slugify(String(body.slug || title)) || `berita-${Date.now()}`;
    const plainText = content.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    const excerpt =
      rawExcerpt || plainText.slice(0, 175) + (plainText.length > 175 ? '...' : '');

    const role = normalizeRole(admin.role);
    const adminUnits = parseUnits(admin.unit);
    const requestedUnit = String(body.unit || '').trim();
    const scopedPembina = isScopedPembina(admin.role, admin.unit, admin.externalRole);
    const isGlobalAdmin = canManageGlobalAdmin(admin.role, admin.unit, admin.externalRole);

    if (isAchievementCategory(category)) {
      if (!canManageAchievementPosts(admin.role, admin.unit, admin.externalRole)) {
        return NextResponse.json(
          { error: 'Artikel kategori Prestasi hanya dapat dibuat oleh Admin Sekolah atau OSIS.' },
          { status: 403 }
        );
      }
    }

    const osisFallbackUnit = adminUnits.find((u) => isOsisUnit(u)) || adminUnits[0] || '';
    const unit =
      role === 'kontributor_siswa' || scopedPembina
        ? requestedUnit || (isAchievementCategory(category) ? osisFallbackUnit : adminUnits[0] || '')
        : requestedUnit;

    if (isAchievementCategory(category) && !isGlobalAdmin && !isOsisUnit(unit)) {
      return NextResponse.json(
        { error: 'Untuk kategori Prestasi, pilih unit OSIS.' },
        { status: 403 }
      );
    }

    if (role === 'kontributor_siswa') {
      if (adminUnits.length === 0) {
        return NextResponse.json(
          { error: 'Akun kontributor belum memiliki unit ekstrakurikuler aktif' },
          { status: 403 }
        );
      }
      if (!canManageUnit(admin.role, admin.unit, unit, admin.externalRole)) {
        return NextResponse.json(
          { error: 'Anda hanya dapat mengirim berita untuk unit organisasi/ekstrakurikuler Anda sendiri' },
          { status: 403 }
        );
      }
    } else if (
      scopedPembina &&
      unit &&
      !canManageUnit(admin.role, admin.unit, unit, admin.externalRole)
    ) {
      return NextResponse.json(
        { error: 'Anda hanya dapat menerbitkan konten untuk unit ekstrakurikuler/OSIS binaan Anda' },
        { status: 403 }
      );
    }

    if (!isValidEventDateInput(body.eventStartDate)) {
      return NextResponse.json(
        { error: 'Format tanggal mulai kegiatan tidak valid' },
        { status: 400 }
      );
    }
    if (!isValidEventDateInput(body.eventEndDate)) {
      return NextResponse.json(
        { error: 'Format tanggal selesai kegiatan tidak valid' },
        { status: 400 }
      );
    }

    const parsedStartDate =
      parseEventDateInput(body.eventStartDate) || parseEventDateInput(getTodayDateInput());
    let parsedEndDate = parseEventDateInput(body.eventEndDate);
    if (parsedStartDate && parsedEndDate && parsedEndDate.getTime() < parsedStartDate.getTime()) {
      return NextResponse.json(
        { error: 'Tanggal selesai kegiatan tidak boleh sebelum tanggal mulai.' },
        { status: 400 }
      );
    }
    if (
      parsedStartDate &&
      parsedEndDate &&
      toDateInputValue(parsedStartDate) === toDateInputValue(parsedEndDate)
    ) {
      parsedEndDate = null;
    }

    const authorLabel =
      (role === 'kontributor_siswa' || scopedPembina) && unit
        ? `${admin.name} (${unit})`
        : admin.name || admin.username;
    const reviewedBy = isApprover && status === 'published' ? admin.name || admin.username : '';
    const publishedAtIso = body.publishedAt
      ? new Date(body.publishedAt).toISOString()
      : new Date().toISOString();
    const eventStartIso = parsedStartDate ? parsedStartDate.toISOString() : null;
    const eventEndIso = parsedEndDate ? parsedEndDate.toISOString() : null;

    if (isLocalFallbackMode()) {
      const store = readLocalStore();
      const exists = store.posts.some((p) => p.slug === baseSlug);
      const slug = exists ? `${baseSlug}-${Date.now().toString().slice(-4)}` : baseSlug;
      const now = new Date().toISOString();
      const post = {
        id: store.nextIds.post++,
        slug,
        title,
        excerpt,
        content,
        category,
        coverImage,
        status,
        eventStartDate: eventStartIso,
        eventEndDate: eventEndIso,
        publishedAt: publishedAtIso,
        authorId: admin.userId,
        authorName: authorLabel,
        reviewedBy,
        reviewNote: '',
        createdAt: now,
        updatedAt: now,
        unit,
        socialLinksJson,
      };
      store.posts.unshift(post);
      writeLocalStore(store);
      return NextResponse.json({ post }, { status: 201 });
    }

    const existing = await prisma.post.findUnique({ where: { slug: baseSlug } });
    const slug = existing ? `${baseSlug}-${Date.now().toString().slice(-4)}` : baseSlug;

    const post = await prisma.post.create({
      data: {
        slug,
        title,
        excerpt,
        content,
        category,
        coverImage,
        status,
        authorId: admin.userId,
        authorName: authorLabel,
        reviewedBy,
        reviewNote: '',
        unit,
        socialLinksJson,
        eventStartDate: parsedStartDate,
        eventEndDate: parsedEndDate,
        publishedAt: new Date(publishedAtIso),
      },
    });

    return NextResponse.json(
      {
        post: {
          ...post,
          eventStartDate: post.eventStartDate ? post.eventStartDate.toISOString() : null,
          eventEndDate: post.eventEndDate ? post.eventEndDate.toISOString() : null,
          publishedAt: post.publishedAt.toISOString(),
        },
      },
      { status: 201 }
    );
  } catch (err) {
    console.error('Create post error:', err);
    return NextResponse.json({ error: 'Gagal menyimpan berita' }, { status: 500 });
  }
}
