import fs from 'fs/promises';
import path from 'path';
import crypto from 'crypto';
import sharp from 'sharp';
import { NextResponse } from 'next/server';
import { requireEventAdmin } from '@/lib/auth';
import { checkRateLimit } from '@/lib/tracerStudyServer';

const ALLOWED_EXTS = new Set(['.jpg', '.jpeg', '.png', '.webp', '.pdf']);
const IMAGE_EXTS = new Set(['.jpg', '.jpeg', '.png', '.webp']);
const MAX_BYTES = 12 * 1024 * 1024; // 12 MB
const MAX_GUIDEBOOK_BYTES = 25 * 1024 * 1024; // 25 MB untuk Juknis PDF

export async function POST(
  req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const auth = await requireEventAdmin(slug);
  if (!auth) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const rl = checkRateLimit(`evt-upload:${auth.session.userId}:${auth.event.id}`, 60, 15 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'Terlalu banyak unggahan dalam waktu singkat. Coba lagi sebentar.' },
      { status: 429 }
    );
  }

  try {
    const formData = await req.formData();
    const file = formData.get('file');
    const categoryRaw = String(formData.get('category') || 'assets')
      .toLowerCase()
      .replace(/[^a-z0-9_-]/g, '');
    const category = ['assets', 'certificates', 'guidebook', 'qris'].includes(categoryRaw)
      ? categoryRaw
      : 'assets';

    if (!(file instanceof File)) {
      return NextResponse.json({ error: 'File tidak ditemukan.' }, { status: 400 });
    }

    const ext = path.extname(file.name).toLowerCase();
    if (category === 'guidebook' && ext !== '.pdf') {
      return NextResponse.json(
        { error: 'File Juknis / Buku Panduan harus berformat PDF (.pdf).' },
        { status: 400 }
      );
    }
    if (!ALLOWED_EXTS.has(ext)) {
      return NextResponse.json(
        { error: 'Format file tidak didukung (gunakan JPG, PNG, WebP, atau PDF).' },
        { status: 400 }
      );
    }
    const maxLimit = category === 'guidebook' ? MAX_GUIDEBOOK_BYTES : MAX_BYTES;
    if (file.size > maxLimit) {
      return NextResponse.json(
        {
          error:
            category === 'guidebook'
              ? 'Ukuran file Juknis PDF maksimal 25 MB.'
              : 'Ukuran file maksimal 12 MB.',
        },
        { status: 400 }
      );
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    if (ext === '.pdf' && buffer.subarray(0, 5).toString('ascii') !== '%PDF-') {
      return NextResponse.json({ error: 'File PDF tidak valid.' }, { status: 400 });
    }

    const uploadRoot = process.env.UPLOAD_DIR || path.join(process.cwd(), 'public', 'uploads');
    const targetDir = path.join(uploadRoot, 'events', auth.event.slug, category);
    await fs.mkdir(targetDir, { recursive: true });

    let outBuffer: Buffer = buffer;
    let outExt = ext;

    if (IMAGE_EXTS.has(ext)) {
      if (category === 'certificates') {
        // Resolusi tinggi untuk cetak sertifikat A4 tajam
        outBuffer = await sharp(buffer)
          .rotate()
          .resize({ width: 2480, height: 2480, fit: 'inside', withoutEnlargement: true })
          .png({ quality: 92 })
          .toBuffer();
        outExt = '.png';
      } else {
        outBuffer = await sharp(buffer)
          .rotate()
          .resize({ width: 1600, height: 1600, fit: 'inside', withoutEnlargement: true })
          .webp({ quality: 84 })
          .toBuffer();
        outExt = '.webp';
      }
    }

    const baseName =
      path
        .basename(file.name, ext)
        .toLowerCase()
        .replace(/[^a-z0-9-_]/g, '-')
        .replace(/-+/g, '-')
        .slice(0, 32) || category;
    const fileName = `${baseName}-${crypto.randomBytes(4).toString('hex')}${outExt}`;
    await fs.writeFile(path.join(targetDir, fileName), outBuffer);

    return NextResponse.json({
      url: `/uploads/events/${auth.event.slug}/${category}/${fileName}`,
      bytes: outBuffer.length,
    });
  } catch (err) {
    console.error('Event panel upload error:', err);
    return NextResponse.json({ error: 'Gagal mengunggah file.' }, { status: 500 });
  }
}
