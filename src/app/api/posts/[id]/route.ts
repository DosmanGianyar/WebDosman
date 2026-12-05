import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const numId = Number(id);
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
    const title = String(body.title || '').trim();
    const content = String(body.content || '').trim();
    const category = String(body.category || 'Berita').trim();
    const coverImage = String(body.coverImage || '/uploads/2025/06/SMAN-1-GIANYAR-2-scaled.png').trim();
    const status = body.status === 'draft' ? 'draft' : 'published';
    const rawExcerpt = String(body.excerpt || '').trim();
    const plainText = content.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
    const excerpt = rawExcerpt || (plainText.slice(0, 175) + (plainText.length > 175 ? '...' : ''));

    const post = await prisma.post.update({
      where: { id: numId },
      data: {
        ...(title ? { title } : {}),
        ...(content ? { content } : {}),
        excerpt,
        category,
        coverImage,
        status,
      },
    });

    return NextResponse.json({ post });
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
    await prisma.post.delete({ where: { id: numId } });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: 'Gagal menghapus berita' }, { status: 500 });
  }
}
