import fs from 'fs/promises';
import path from 'path';
import crypto from 'crypto';
import sharp from 'sharp';
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { checkRateLimit, getClientIp } from '@/lib/tracerStudyServer';
import { isRegistrationCurrentlyOpen } from '@/lib/competitionEvents';
import { createSignedUploadToken } from '@/lib/eventSecurity';

const IMAGE_EXTS = new Set(['.jpg', '.jpeg', '.png', '.webp']);
const ALL_EXTS = new Set(['.jpg', '.jpeg', '.png', '.webp', '.pdf']);
const MAX_BYTES = 5 * 1024 * 1024; // 5 MB

export async function POST(
  req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const ip = getClientIp(req);
  const rl = checkRateLimit(`pub-evt-upload:${slug}:${ip}`, 25, 30 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'Terlalu banyak unggahan. Coba lagi beberapa saat lagi.' },
      { status: 429 }
    );
  }

  const event = await prisma.competitionEvent.findUnique({
    where: { slug: String(slug || '').trim().toLowerCase() },
  });
  if (!event || !event.isActive) {
    return NextResponse.json({ error: 'Kegiatan tidak ditemukan.' }, { status: 404 });
  }

  try {
    const formData = await req.formData();
    const file = formData.get('file');
    const kindRaw = String(formData.get('kind') || 'attachment').toLowerCase();
    const kind = ['photo', 'payment', 'attachment'].includes(kindRaw) ? kindRaw : 'attachment';

    // Upload bukti pembayaran tetap diizinkan selama kegiatan aktif (untuk susulan/revisi bukti bayar)
    if (kind !== 'payment') {
      const openState = isRegistrationCurrentlyOpen(event);
      if (!openState.open) {
        return NextResponse.json({ error: openState.reason }, { status: 403 });
      }
    }

    if (!(file instanceof File)) {
      return NextResponse.json({ error: 'File tidak ditemukan.' }, { status: 400 });
    }

    const ext = path.extname(file.name).toLowerCase();
    const allowed = kind === 'photo' ? IMAGE_EXTS : ALL_EXTS;
    if (!allowed.has(ext)) {
      return NextResponse.json(
        {
          error:
            kind === 'photo'
              ? 'Pas foto wajib berformat JPG, PNG, atau WebP.'
              : 'Format file wajib JPG, PNG, WebP, atau PDF.',
        },
        { status: 400 }
      );
    }

    if (file.size > MAX_BYTES) {
      return NextResponse.json({ error: 'Ukuran file maksimal 5 MB.' }, { status: 400 });
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    if (ext === '.pdf' && buffer.subarray(0, 5).toString('ascii') !== '%PDF-') {
      return NextResponse.json({ error: 'File PDF tidak valid.' }, { status: 400 });
    }

    const uploadRoot = process.env.UPLOAD_DIR || path.join(process.cwd(), 'public', 'uploads');
    const targetDir = path.join(uploadRoot, 'events', event.slug, 'submissions', kind);
    await fs.mkdir(targetDir, { recursive: true });

    let outBuffer: Buffer = buffer;
    let outExt = ext;
    if (IMAGE_EXTS.has(ext)) {
      const maxDim = kind === 'photo' ? 720 : 1400;
      outBuffer = await sharp(buffer)
        .rotate()
        .resize({ width: maxDim, height: maxDim, fit: 'inside', withoutEnlargement: true })
        .webp({ quality: 82 })
        .toBuffer();
      outExt = '.webp';
    }

    const fileName = `${kind}-${crypto.randomBytes(12).toString('hex')}${outExt}`;
    await fs.writeFile(path.join(targetDir, fileName), outBuffer);

    const fileUrl = `/uploads/events/${event.slug}/submissions/${kind}/${fileName}`;
    const uploadToken = createSignedUploadToken({
      slug: event.slug,
      kind: kind as 'photo' | 'payment' | 'attachment',
      url: fileUrl,
    });

    return NextResponse.json({
      url: fileUrl,
      uploadToken,
      bytes: outBuffer.length,
    });
  } catch (err) {
    console.error('Public event upload error:', err);
    return NextResponse.json({ error: 'Gagal mengunggah berkas.' }, { status: 500 });
  }
}
