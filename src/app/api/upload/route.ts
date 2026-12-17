import fs from 'fs/promises';
import path from 'path';
import crypto from 'crypto';
import sharp from 'sharp';
import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { checkRateLimit } from '@/lib/tracerStudyServer';

const VIDEO_EXTS = new Set(['.mp4', '.webm', '.mov', '.m4v']);
const ALLOWED_EXTS = new Set([
  '.jpg',
  '.jpeg',
  '.png',
  '.webp',
  '.gif',
  '.pdf',
  ...VIDEO_EXTS,
]);
const COMPRESS_EXTS = new Set(['.jpg', '.jpeg', '.png', '.webp']);
const MAX_IMAGE_PDF_BYTES = 12 * 1024 * 1024; // 12 MB
const MAX_VIDEO_BYTES = 50 * 1024 * 1024; // 50 MB

function hasValidBinarySignature(ext: string, buf: Buffer): boolean {
  if (buf.length < 4) return false;
  if (ext === '.pdf') {
    return buf.subarray(0, 5).toString('ascii') === '%PDF-';
  }
  if (ext === '.gif') {
    const header = buf.subarray(0, 6).toString('ascii');
    return header === 'GIF87a' || header === 'GIF89a';
  }
  if (ext === '.webm') {
    return buf[0] === 0x1a && buf[1] === 0x45 && buf[2] === 0xdf && buf[3] === 0xa3;
  }
  if (ext === '.mp4' || ext === '.mov' || ext === '.m4v') {
    if (buf.length < 8) return false;
    const box = buf.subarray(4, 8).toString('ascii');
    return box === 'ftyp' || box === 'moov' || box === 'mdat' || box === 'wide' || box === 'free';
  }
  return true;
}

export async function POST(req: Request) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const rl = checkRateLimit(`upload:${admin.userId}`, 60, 15 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'Terlalu banyak unggahan dalam waktu singkat. Coba lagi beberapa menit lagi.' },
      { status: 429 }
    );
  }

  try {
    const formData = await req.formData();
    const file = formData.get('file');
    if (!(file instanceof File)) {
      return NextResponse.json({ error: 'File tidak ditemukan' }, { status: 400 });
    }

    const ext = path.extname(file.name).toLowerCase();
    if (!ALLOWED_EXTS.has(ext)) {
      return NextResponse.json(
        { error: 'Tipe file tidak diizinkan (gunakan JPG, PNG, WebP, GIF, PDF, atau MP4/WebM/MOV)' },
        { status: 400 }
      );
    }

    const isVideo = VIDEO_EXTS.has(ext);
    const maxBytes = isVideo ? MAX_VIDEO_BYTES : MAX_IMAGE_PDF_BYTES;
    if (file.size > maxBytes) {
      return NextResponse.json(
        { error: isVideo ? 'Ukuran video maksimal 50 MB' : 'Ukuran file maksimal 12 MB' },
        { status: 400 }
      );
    }

    const now = new Date();
    const year = String(now.getFullYear());
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const baseName =
      path
        .basename(file.name, ext)
        .toLowerCase()
        .replace(/[^a-z0-9-_]/g, '-')
        .replace(/-+/g, '-')
        .slice(0, 40) || 'media';

    const uploadRoot = process.env.UPLOAD_DIR || path.join(process.cwd(), 'public', 'uploads');
    const targetDir = path.join(uploadRoot, year, month);
    await fs.mkdir(targetDir, { recursive: true });

    const buffer = Buffer.from(await file.arrayBuffer());
    if (!COMPRESS_EXTS.has(ext) && !hasValidBinarySignature(ext, buffer)) {
      return NextResponse.json(
        { error: 'Isi file tidak sesuai dengan format yang diizinkan.' },
        { status: 400 }
      );
    }
    let outBuffer: Buffer = buffer;
    let outExt = ext;

    if (COMPRESS_EXTS.has(ext)) {
      outBuffer = await sharp(buffer)
        .rotate()
        .resize({ width: 1600, height: 1600, fit: 'inside', withoutEnlargement: true })
        .webp({ quality: 82 })
        .toBuffer();
      outExt = '.webp';
    }

    const fileName = `${baseName}-${crypto.randomBytes(4).toString('hex')}${outExt}`;
    await fs.writeFile(path.join(targetDir, fileName), outBuffer);

    return NextResponse.json({
      url: `/uploads/${year}/${month}/${fileName}`,
      bytes: outBuffer.length,
      kind: isVideo ? 'video' : ext === '.pdf' ? 'pdf' : 'image',
    });
  } catch (err) {
    console.error('Upload error:', err);
    return NextResponse.json({ error: 'Gagal mengunggah file' }, { status: 500 });
  }
}
