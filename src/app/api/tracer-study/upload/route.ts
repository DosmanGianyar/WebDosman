import fs from 'fs/promises';
import path from 'path';
import crypto from 'crypto';
import sharp from 'sharp';
import { NextResponse } from 'next/server';
import { checkRateLimit, getClientIp } from '@/lib/tracerStudyServer';

const ALLOWED_IMAGE_EXTS = new Set(['.jpg', '.jpeg', '.png', '.webp']);
const MAX_PHOTO_BYTES = 5 * 1024 * 1024; // 5 MB

export async function POST(req: Request) {
  const ip = getClientIp(req);
  const rl = checkRateLimit(`tracer-upload:${ip}`, 10, 60 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'Batas unggah foto tercapai. Silakan coba lagi beberapa saat lagi.' },
      { status: 429 }
    );
  }

  try {
    const formData = await req.formData();
    const file = formData.get('file');
    if (!(file instanceof File)) {
      return NextResponse.json({ error: 'File foto tidak ditemukan.' }, { status: 400 });
    }

    const ext = path.extname(file.name).toLowerCase();
    if (!ALLOWED_IMAGE_EXTS.has(ext)) {
      return NextResponse.json(
        { error: 'Gunakan file foto berformat JPG, PNG, atau WebP.' },
        { status: 400 }
      );
    }

    if (file.size > MAX_PHOTO_BYTES) {
      return NextResponse.json(
        { error: 'Ukuran foto maksimal 5 MB.' },
        { status: 400 }
      );
    }

    const now = new Date();
    const year = String(now.getFullYear());
    const uploadRoot = process.env.UPLOAD_DIR || path.join(process.cwd(), 'public', 'uploads');
    const targetDir = path.join(uploadRoot, 'alumni', year);
    await fs.mkdir(targetDir, { recursive: true });

    const buffer = Buffer.from(await file.arrayBuffer());
    const outBuffer = await sharp(buffer)
      .rotate()
      .resize({ width: 600, height: 600, fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 80 })
      .toBuffer();

    const fileName = `alumni-${crypto.randomBytes(6).toString('hex')}.webp`;
    await fs.writeFile(path.join(targetDir, fileName), outBuffer);

    return NextResponse.json({
      url: `/uploads/alumni/${year}/${fileName}`,
      bytes: outBuffer.length,
    });
  } catch (err) {
    console.error('Tracer photo upload error:', err);
    return NextResponse.json({ error: 'Gagal mengunggah foto profil.' }, { status: 500 });
  }
}
