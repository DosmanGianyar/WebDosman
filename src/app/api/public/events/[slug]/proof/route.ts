import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import {
  isValidNisn,
  normalizeNisn,
  parseContactInfo,
} from '@/lib/competitionEvents';
import { generateRegistrationProofPdf } from '@/lib/certificatePdf';

export async function GET(
  req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const { searchParams } = new URL(req.url);
  const nisn = normalizeNisn(searchParams.get('nisn') || '');
  const regNo = String(searchParams.get('regNo') || '').trim();

  if (!isValidNisn(nisn) || !regNo) {
    return NextResponse.json(
      { error: 'Parameter NISN dan Nomor Pendaftaran wajib diisi.' },
      { status: 400 }
    );
  }

  const event = await prisma.competitionEvent.findUnique({
    where: { slug: String(slug || '').trim().toLowerCase() },
  });
  if (!event || !event.isActive) {
    return NextResponse.json({ error: 'Kegiatan tidak ditemukan.' }, { status: 404 });
  }

  const reg = await prisma.competitionRegistration.findFirst({
    where: {
      eventId: event.id,
      registrationNo: regNo,
      OR: [{ nisn }, { members: { some: { nisn } } }],
    },
    include: {
      branch: true,
      members: { orderBy: { memberOrder: 'asc' } },
    },
  });

  if (!reg) {
    return NextResponse.json({ error: 'Bukti pendaftaran tidak ditemukan.' }, { status: 404 });
  }

  // Kunci unduhan bukti pendaftaran jika cabang berbayar dan belum lunas serta belum unggah bukti bayar valid
  const canDownloadProof =
    reg.branch.feeAmount <= 0 ||
    reg.paymentStatus === 'verified' ||
    (Boolean(reg.paymentProofUrl) &&
      reg.paymentStatus !== 'unpaid' &&
      reg.paymentStatus !== 'rejected');
  if (!canDownloadProof) {
    return NextResponse.json(
      {
        error:
          'Bukti pendaftaran baru dapat diunduh setelah pembayaran diverifikasi panitia atau bukti pembayaran diunggah.',
      },
      { status: 403 }
    );
  }

  const contact = parseContactInfo(event.contactInfoJson);
  const siteBase = (process.env.NEXT_PUBLIC_SITE_URL || 'https://sman1-gianyar.sch.id').replace(
    /\/+$/,
    ''
  );
  const lookupUrl = `${siteBase}/kegiatan/${encodeURIComponent(event.slug)}?tab=cek&nisn=${encodeURIComponent(nisn)}`;

  const pdfBytes = await generateRegistrationProofPdf({
    eventName: event.name,
    eventTagline: event.tagline,
    eventYear: event.year,
    eventLogoUrl: event.logoUrl,
    venue: contact.venue,
    eventDateText: contact.eventDateText,
    registrationNo: reg.registrationNo,
    branchName: reg.branch.name,
    branchCode: reg.branch.code,
    branchLevel: reg.branch.level,
    participantType: reg.branch.participantType,
    teamName: reg.teamName,
    nisn: reg.nisn,
    fullName: reg.fullName,
    schoolName: reg.schoolName,
    gradeLevel: reg.gradeLevel,
    phone: reg.phone,
    email: reg.email,
    photoUrl: reg.photoUrl,
    status: reg.status,
    paymentStatus: reg.paymentStatus,
    feeAmount: reg.branch.feeAmount,
    registeredAtText: new Intl.DateTimeFormat('id-ID', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(reg.createdAt),
    members: reg.members.map((m) => ({
      nisn: m.nisn,
      fullName: m.fullName,
      gradeLevel: m.gradeLevel,
    })),
    lookupUrl,
  });

  return new NextResponse(Buffer.from(pdfBytes), {
    status: 200,
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="bukti-pendaftaran-${reg.registrationNo}.pdf"`,
      'Cache-Control': 'no-store',
    },
  });
}
