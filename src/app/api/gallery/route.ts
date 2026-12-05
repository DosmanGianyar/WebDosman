import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';
import { getGalleries } from '@/lib/data';

export async function GET() {
  const galleries = await getGalleries();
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
    const imageUrl = String(body.imageUrl || '').trim();
    const sortOrder = Number(body.sortOrder || 0);

    if (!title || !imageUrl) {
      return NextResponse.json({ error: 'Judul dan URL gambar wajib diisi' }, { status: 400 });
    }

    const item = await prisma.galleryItem.create({
      data: { album, title, imageUrl, sortOrder },
    });
    return NextResponse.json({ item }, { status: 201 });
  } catch (err) {
    console.error('Create gallery error:', err);
    return NextResponse.json({ error: 'Gagal menambah galeri' }, { status: 500 });
  }
}
