import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { isLocalFallbackMode, readLocalStore, writeLocalStore } from '@/lib/localStore';
import { canApproveContent, canManageUnit, normalizeRole, requireAdmin } from '@/lib/auth';
import { parseUnits } from '@/lib/simak';
import { getPosts } from '@/lib/data';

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
    const content = String(body.content || '').trim();
    const category = String(body.category || 'Berita').trim();
    const coverImage = String(
      body.coverImage || '/uploads/2025/06/SMAN-1-GIANYAR-2-scaled.png'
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

    if (!title || !content) {
      return NextResponse.json({ error: 'Judul dan isi berita wajib diisi' }, { status: 400 });
    }

    const baseSlug = slugify(String(body.slug || title)) || `berita-${Date.now()}`;
    const plainText = content.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    const excerpt =
      rawExcerpt || plainText.slice(0, 175) + (plainText.length > 175 ? '...' : '');

    const role = normalizeRole(admin.role);
    const adminUnits = parseUnits(admin.unit);
    const requestedUnit = String(body.unit || '').trim();
    const unit =
      role === 'kontributor_siswa'
        ? requestedUnit || adminUnits[0] || ''
        : requestedUnit;

    if (role === 'kontributor_siswa') {
      if (adminUnits.length === 0) {
        return NextResponse.json(
          { error: 'Akun kontributor belum memiliki unit ekstrakurikuler aktif' },
          { status: 403 }
        );
      }
      if (!canManageUnit(admin.role, admin.unit, unit)) {
        return NextResponse.json(
          { error: 'Anda hanya dapat mengirim berita untuk unit organisasi/ekstrakurikuler Anda sendiri' },
          { status: 403 }
        );
      }
    }

    const authorLabel =
      role === 'kontributor_siswa' && unit
        ? `${admin.name} (${unit})`
        : admin.name || admin.username;
    const reviewedBy = isApprover && status === 'published' ? admin.name || admin.username : '';
    const publishedAtIso = body.publishedAt
      ? new Date(body.publishedAt).toISOString()
      : new Date().toISOString();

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
        publishedAt: publishedAtIso,
        authorId: admin.userId,
        authorName: authorLabel,
        reviewedBy,
        reviewNote: '',
        createdAt: now,
        updatedAt: now,
        unit,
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
        publishedAt: new Date(publishedAtIso),
      },
    });

    return NextResponse.json(
      {
        post: {
          ...post,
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
