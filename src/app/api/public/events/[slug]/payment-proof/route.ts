import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { checkRateLimit, getClientIp } from '@/lib/tracerStudyServer';
import {
  assertUploadedEventFileExists,
  createSignedEventToken,
  verifySignedEventToken,
  verifySignedUploadToken,
} from '@/lib/eventSecurity';

/**
 * Mengunggah / memperbarui bukti transfer pembayaran oleh peserta yang sudah terdaftar.
 * Wajib menyertakan token HMAC `paymentToken` (dari /register atau /lookup) dan
 * `uploadToken` (dari /upload) agar tidak bisa dimanipulasi dengan menebak URL/NISN.
 */
export async function POST(
  req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const cleanSlug = String(slug || '').trim().toLowerCase();
  const ip = getClientIp(req);
  const rl = checkRateLimit(`pub-evt-pay:${cleanSlug}:${ip}`, 15, 30 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'Terlalu banyak percobaan. Silakan coba beberapa saat lagi.' },
      { status: 429 }
    );
  }

  const event = await prisma.competitionEvent.findUnique({
    where: { slug: cleanSlug },
  });
  if (!event || !event.isActive) {
    return NextResponse.json({ error: 'Kegiatan tidak ditemukan.' }, { status: 404 });
  }

  try {
    const body = await req.json();
    const paymentToken = String(body.paymentToken || '').trim();
    const uploadToken = String(body.uploadToken || '').trim();
    const paymentProofUrl = String(body.paymentProofUrl || '').trim().slice(0, 500);

    const verifiedPay = verifySignedEventToken(paymentToken, {
      action: 'payment_upload',
      slug: event.slug,
    });
    if (!verifiedPay) {
      return NextResponse.json(
        {
          error:
            'Sesi unggah bukti pembayaran tidak valid atau kedaluwarsa. Silakan periksa kembali lewat tab Cek Status menggunakan NISN.',
        },
        { status: 403 }
      );
    }

    const validUploadToken = verifySignedUploadToken(uploadToken, {
      slug: event.slug,
      kind: 'payment',
      url: paymentProofUrl,
    });
    if (!validUploadToken) {
      return NextResponse.json(
        { error: 'Token berkas bukti pembayaran tidak valid. Silakan unggah ulang file.' },
        { status: 403 }
      );
    }

    const fileExists = await assertUploadedEventFileExists(
      paymentProofUrl,
      event.slug,
      'payment'
    );
    if (!fileExists) {
      return NextResponse.json(
        { error: 'File bukti pembayaran tidak ditemukan di server. Silakan unggah ulang.' },
        { status: 400 }
      );
    }

    const reg = await prisma.competitionRegistration.findFirst({
      where: {
        id: verifiedPay.id,
        eventId: event.id,
        registrationNo: verifiedPay.r,
        OR: [{ nisn: verifiedPay.n }, { members: { some: { nisn: verifiedPay.n } } }],
      },
      include: { branch: { select: { feeAmount: true } } },
    });

    if (!reg) {
      return NextResponse.json(
        { error: 'Data pendaftaran tidak ditemukan.' },
        { status: 404 }
      );
    }

    if (reg.branch.feeAmount <= 0) {
      return NextResponse.json(
        { error: 'Cabang lomba ini gratis dan tidak memerlukan bukti pembayaran.' },
        { status: 400 }
      );
    }

    if (reg.status === 'rejected') {
      return NextResponse.json(
        { error: 'Pendaftaran ini berstatus ditolak. Hubungi panitia kegiatan.' },
        { status: 403 }
      );
    }

    if (reg.paymentStatus === 'verified') {
      return NextResponse.json(
        { error: 'Pembayaran untuk pendaftaran ini sudah terverifikasi lunas.' },
        { status: 400 }
      );
    }

    // Endpoint publik HANYA boleh mengatur status ke 'pending' (menunggu verifikasi admin)
    const updated = await prisma.competitionRegistration.update({
      where: { id: reg.id },
      data: {
        paymentProofUrl,
        paymentStatus: 'pending',
      },
    });

    const proofToken = createSignedEventToken({
      action: 'proof',
      slug: event.slug,
      nisn: verifiedPay.n,
      regNo: updated.registrationNo,
      regId: updated.id,
    });

    return NextResponse.json({
      ok: true,
      paymentStatus: updated.paymentStatus,
      canDownloadProof: true,
      proofDownloadUrl: `/api/public/events/${encodeURIComponent(event.slug)}/proof?t=${encodeURIComponent(proofToken)}`,
    });
  } catch (err) {
    console.error('Upload payment proof update error:', err);
    return NextResponse.json(
      { error: 'Gagal menyimpan bukti pembayaran.' },
      { status: 500 }
    );
  }
}
