import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { checkRateLimit, getClientIp } from '@/lib/tracerStudyServer';
import { isValidNisn, normalizeNisn } from '@/lib/competitionEvents';

/**
 * Mengunggah / memperbarui bukti transfer pembayaran oleh peserta yang sudah terdaftar
 * (berdasarkan NISN + Nomor Pendaftaran) agar Bukti Pendaftaran PDF dapat diunduh.
 */
export async function POST(
  req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const ip = getClientIp(req);
  const rl = checkRateLimit(`pub-evt-pay:${slug}:${ip}`, 20, 30 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'Terlalu banyak percobaan. Silakan coba beberapa saat lagi.' },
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
    const body = await req.json();
    const nisn = normalizeNisn(body.nisn);
    const registrationNo = String(body.registrationNo || '').trim();
    const paymentProofUrl = String(body.paymentProofUrl || '').trim().slice(0, 500);

    if (!isValidNisn(nisn) || !registrationNo) {
      return NextResponse.json(
        { error: 'NISN (10 digit) dan Nomor Pendaftaran wajib diisi.' },
        { status: 400 }
      );
    }
    if (!paymentProofUrl.startsWith(`/uploads/events/${event.slug}/submissions/payment/`)) {
      return NextResponse.json(
        { error: 'File bukti pembayaran tidak valid. Silakan unggah ulang.' },
        { status: 400 }
      );
    }

    const reg = await prisma.competitionRegistration.findFirst({
      where: {
        eventId: event.id,
        registrationNo,
        OR: [{ nisn }, { members: { some: { nisn } } }],
      },
      include: { branch: { select: { feeAmount: true } } },
    });

    if (!reg) {
      return NextResponse.json(
        { error: 'Data pendaftaran tidak ditemukan untuk NISN tersebut.' },
        { status: 404 }
      );
    }

    if (reg.paymentStatus === 'verified') {
      return NextResponse.json(
        { error: 'Pembayaran untuk pendaftaran ini sudah terverifikasi lunas.' },
        { status: 400 }
      );
    }

    const updated = await prisma.competitionRegistration.update({
      where: { id: reg.id },
      data: {
        paymentProofUrl,
        paymentStatus: 'pending',
      },
    });

    return NextResponse.json({
      ok: true,
      paymentStatus: updated.paymentStatus,
      paymentProofUrl: updated.paymentProofUrl,
      canDownloadProof: true,
      proofDownloadUrl: `/api/public/events/${encodeURIComponent(event.slug)}/proof?nisn=${encodeURIComponent(nisn)}&regNo=${encodeURIComponent(updated.registrationNo)}`,
    });
  } catch (err) {
    console.error('Upload payment proof update error:', err);
    return NextResponse.json(
      { error: 'Gagal menyimpan bukti pembayaran.' },
      { status: 500 }
    );
  }
}
