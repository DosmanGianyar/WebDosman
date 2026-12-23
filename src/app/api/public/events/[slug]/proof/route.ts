import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import {
  generateMoodleCohortId,
  generateMoodlePassword,
  generateMoodleUsername,
  parseContactInfo,
} from '@/lib/competitionEvents';
import { generateRegistrationProofPdf } from '@/lib/certificatePdf';
import { verifySignedEventToken } from '@/lib/eventSecurity';
import { checkRateLimit, getClientIp } from '@/lib/tracerStudyServer';

export async function GET(
  req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const cleanSlug = String(slug || '').trim().toLowerCase();
  const ip = getClientIp(req);
  const rl = checkRateLimit(`pub-evt-proof:${cleanSlug}:${ip}`, 25, 15 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'Terlalu banyak permintaan unduhan. Silakan tunggu beberapa menit.' },
      { status: 429 }
    );
  }

  const { searchParams } = new URL(req.url);
  const token = searchParams.get('t');
  const verified = verifySignedEventToken(token, { action: 'proof', slug: cleanSlug });
  if (!verified) {
    return NextResponse.json(
      {
        error:
          'Tautan unduhan tidak valid atau sudah kedaluwarsa. Silakan periksa kembali lewat tab Cek Status menggunakan NISN Anda.',
      },
      { status: 403 }
    );
  }

  const nisn = verified.n;
  const regNo = verified.r;

  const event = await prisma.competitionEvent.findUnique({
    where: { slug: cleanSlug },
  });
  if (!event || !event.isActive) {
    return NextResponse.json({ error: 'Kegiatan tidak ditemukan.' }, { status: 404 });
  }

  const reg = await prisma.competitionRegistration.findFirst({
    where: {
      id: verified.id,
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

  // Pastikan peserta yang sudah terverifikasi selalu memiliki kredensial Moodle & Cohort
  let moodleUsername = '';
  let moodlePassword = '';
  let moodleCohort = '';
  if (reg.status === 'verified') {
    moodleUsername =
      reg.moodleUsername || generateMoodleUsername(event.slug, reg.branch.code, reg.nisn);
    moodlePassword = reg.moodlePassword || generateMoodlePassword();
    moodleCohort =
      reg.moodleCohort ||
      generateMoodleCohortId(event.slug, event.year, reg.branch.code, reg.branch.level);
    if (!reg.moodleUsername || !reg.moodlePassword || !reg.moodleCohort) {
      await prisma.competitionRegistration.update({
        where: { id: reg.id },
        data: { moodleUsername, moodlePassword, moodleCohort },
      });
    }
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
    moodleUsername,
    moodlePassword,
    moodleCohort,
  });

  return new NextResponse(Buffer.from(pdfBytes), {
    status: 200,
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="bukti-pendaftaran-${reg.registrationNo}.pdf"`,
      'Cache-Control': 'private, no-store, max-age=0',
      'X-Robots-Tag': 'noindex, nofollow',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}
