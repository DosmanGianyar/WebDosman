import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { checkRateLimit, getClientIp } from '@/lib/tracerStudyServer';
import {
  isValidBirthDate,
  isValidNisn,
  normalizeBirthDate,
  normalizeNisn,
} from '@/lib/competitionEvents';
import { createSignedEventToken } from '@/lib/eventSecurity';

export async function POST(
  req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const ip = getClientIp(req);
  const rl = checkRateLimit(`pub-evt-lookup:${slug}:${ip}`, 20, 15 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'Terlalu banyak pencarian. Coba lagi beberapa menit lagi.' },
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
    const birthDate = normalizeBirthDate(body.birthDate);
    if (!isValidNisn(nisn)) {
      return NextResponse.json(
        { error: 'Masukkan NISN yang valid (tepat 10 digit angka).' },
        { status: 400 }
      );
    }
    if (!isValidBirthDate(birthDate)) {
      return NextResponse.json(
        { error: 'Pilih Tanggal Lahir yang sesuai dengan data pendaftaran.' },
        { status: 400 }
      );
    }

    const [asLead, asMember] = await Promise.all([
      prisma.competitionRegistration.findMany({
        where: { eventId: event.id, nisn, birthDate },
        orderBy: { createdAt: 'desc' },
        include: {
          branch: { select: { code: true, name: true, level: true, participantType: true, feeAmount: true } },
          members: { orderBy: { memberOrder: 'asc' }, select: { nisn: true, fullName: true, gradeLevel: true } },
        },
      }),
      prisma.competitionTeamMember.findMany({
        where: { eventId: event.id, nisn, birthDate },
        orderBy: { createdAt: 'desc' },
        include: {
          registration: {
            include: {
              branch: { select: { code: true, name: true, level: true, participantType: true, feeAmount: true } },
              members: { orderBy: { memberOrder: 'asc' }, select: { nisn: true, fullName: true, gradeLevel: true } },
            },
          },
        },
      }),
    ]);

    const canDownload = (r: {
      branch: { feeAmount: number };
      paymentProofUrl: string;
      paymentStatus: string;
    }) =>
      r.branch.feeAmount <= 0 ||
      r.paymentStatus === 'verified' ||
      (Boolean(r.paymentProofUrl) &&
        r.paymentStatus !== 'unpaid' &&
        r.paymentStatus !== 'rejected');

    const items = [
      ...asLead.map((r) => {
        const allowProof = canDownload(r);
        const allowCert = Boolean(
          event.certificateDownloadEnabled && r.certificateIssued && r.status !== 'rejected'
        );
        const proofToken = allowProof
          ? createSignedEventToken({
              action: 'proof',
              slug: event.slug,
              nisn,
              regNo: r.registrationNo,
              regId: r.id,
            })
          : null;
        const certToken = allowCert
          ? createSignedEventToken({
              action: 'certificate',
              slug: event.slug,
              nisn,
              regNo: r.registrationNo,
              regId: r.id,
            })
          : null;
        const paymentToken =
          r.branch.feeAmount > 0 && r.paymentStatus !== 'verified' && r.status !== 'rejected'
            ? createSignedEventToken({
                action: 'payment_upload',
                slug: event.slug,
                nisn,
                regNo: r.registrationNo,
                regId: r.id,
              })
            : null;
        return {
          registrationNo: r.registrationNo,
          roleInTeam: r.branch.participantType === 'tim' ? 'Ketua Tim' : 'Peserta Individu',
          nisn: r.nisn,
          participantName: r.fullName,
          teamName: r.teamName,
          schoolName: r.schoolName,
          branchName: r.branch.name,
          branchLevel: r.branch.level,
          status: r.status,
          paymentStatus: r.paymentStatus,
          hasPaymentProof: Boolean(r.paymentProofUrl),
          canDownloadProof: allowProof,
          paymentToken,
          feeAmount: r.branch.feeAmount,
          reviewNote: r.reviewNote,
          awardLabel: r.awardLabel,
          certificateIssued: Boolean(r.certificateIssued),
          certificateAvailable: allowCert,
          certificateNumber: r.certificateIssued ? r.certificateNumber : '',
          proofDownloadUrl: proofToken
            ? `/api/public/events/${encodeURIComponent(event.slug)}/proof?t=${encodeURIComponent(proofToken)}`
            : null,
          certificateDownloadUrl: certToken
            ? `/api/public/events/${encodeURIComponent(event.slug)}/certificate?t=${encodeURIComponent(certToken)}`
            : null,
          members: r.members,
          registeredAt: r.createdAt.toISOString(),
        };
      }),
      ...asMember.map((m) => {
        const r = m.registration;
        const allowProof = canDownload(r);
        const canDownloadCert = Boolean(
          event.certificateDownloadEnabled && m.certificateIssued && r.status !== 'rejected'
        );
        const proofToken = allowProof
          ? createSignedEventToken({
              action: 'proof',
              slug: event.slug,
              nisn,
              regNo: r.registrationNo,
              regId: r.id,
            })
          : null;
        const certToken = canDownloadCert
          ? createSignedEventToken({
              action: 'certificate',
              slug: event.slug,
              nisn,
              regNo: r.registrationNo,
              regId: r.id,
            })
          : null;
        const paymentToken =
          r.branch.feeAmount > 0 && r.paymentStatus !== 'verified' && r.status !== 'rejected'
            ? createSignedEventToken({
                action: 'payment_upload',
                slug: event.slug,
                nisn,
                regNo: r.registrationNo,
                regId: r.id,
              })
            : null;
        return {
          registrationNo: r.registrationNo,
          roleInTeam: `Anggota Tim #${m.memberOrder}`,
          nisn: m.nisn,
          participantName: m.fullName,
          teamName: r.teamName,
          schoolName: r.schoolName,
          branchName: r.branch.name,
          branchLevel: r.branch.level,
          status: r.status,
          paymentStatus: r.paymentStatus,
          hasPaymentProof: Boolean(r.paymentProofUrl),
          canDownloadProof: allowProof,
          paymentToken,
          feeAmount: r.branch.feeAmount,
          reviewNote: r.reviewNote,
          awardLabel: r.awardLabel,
          certificateIssued: Boolean(m.certificateIssued),
          certificateAvailable: canDownloadCert,
          certificateNumber: m.certificateIssued ? m.certificateNumber : '',
          proofDownloadUrl: proofToken
            ? `/api/public/events/${encodeURIComponent(event.slug)}/proof?t=${encodeURIComponent(proofToken)}`
            : null,
          certificateDownloadUrl: certToken
            ? `/api/public/events/${encodeURIComponent(event.slug)}/certificate?t=${encodeURIComponent(certToken)}`
            : null,
          members: r.members,
          registeredAt: r.createdAt.toISOString(),
        };
      }),
    ];

    return NextResponse.json(
      {
        found: items.length > 0,
        items,
      },
      {
        headers: {
          'Cache-Control': 'private, no-store',
          'X-Robots-Tag': 'noindex, nofollow',
        },
      }
    );
  } catch (err) {
    console.error('Public event lookup error:', err);
    return NextResponse.json({ error: 'Gagal memeriksa data NISN.' }, { status: 500 });
  }
}
