import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';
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
    const coverImage = String(body.coverImage || '/uploads/2025/06/SMAN-1-GIANYAR-2-scaled.png').trim();
    const status = body.status === 'draft' ? 'draft' : 'published';
    const rawExcerpt = String(body.excerpt || '').trim();

    if (!title || !content) {
      return NextResponse.json({ error: 'Judul dan isi berita wajib diisi' }, { status: 400 });
    }

    const baseSlug = slugify(String(body.slug || title)) || `berita-${Date.now()}`;
    const existing = await prisma.post.findUnique({ where: { slug: baseSlug } });
    const slug = existing ? `${baseSlug}-${Date.now().toString().slice(-4)}` : baseSlug;

    const plainText = content.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    const excerpt = rawExcerpt || (plainText.slice(0, 175) + (plainText.length > 175 ? '...' : ''));

    const post = await prisma.post.create({
      data: {
        slug,
        title,
        excerpt,
        content,
        category,
        coverImage,
        status,
        publishedAt: body.publishedAt ? new Date(body.publishedAt) : new Date(),
      },
    });

    return NextResponse.json({ post }, { status: 201 });
  } catch (err) {
    console.error('Create post error:', err);
    return NextResponse.json({ error: 'Gagal menyimpan berita' }, { status: 500 });
  }
}
