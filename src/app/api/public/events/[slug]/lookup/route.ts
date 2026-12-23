import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { checkRateLimit, getClientIp } from '@/lib/tracerStudyServer';
import { isValidNisn, normalizeNisn } from '@/lib/competitionEvents';

export async function POST(
  req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const ip = getClientIp(req);
  const rl = checkRateLimit(`pub-evt-lookup:${slug}:${ip}`, 40, 15 * 60 * 1000);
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
    if (!isValidNisn(nisn)) {
      return NextResponse.json(
        { error: 'Masukkan NISN yang valid (tepat 10 digit angka).' },
        { status: 400 }
      );
    }

    const [asLead, asMember] = await Promise.all([
      prisma.competitionRegistration.findMany({
        where: { eventId: event.id, nisn },
        orderBy: { createdAt: 'desc' },
        include: {
          branch: { select: { code: true, name: true, level: true, participantType: true, feeAmount: true } },
          members: { orderBy: { memberOrder: 'asc' }, select: { nisn: true, fullName: true, gradeLevel: true } },
        },
      }),
      prisma.competitionTeamMember.findMany({
        where: { eventId: event.id, nisn },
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
          feeAmount: r.branch.feeAmount,
          reviewNote: r.reviewNote,
          awardLabel: r.awardLabel,
          certificateIssued: Boolean(r.certificateIssued),
          certificateAvailable: Boolean(event.certificateDownloadEnabled && r.certificateIssued),
          certificateNumber: r.certificateIssued ? r.certificateNumber : '',
          proofDownloadUrl: allowProof
            ? `/api/public/events/${encodeURIComponent(event.slug)}/proof?nisn=${encodeURIComponent(nisn)}&regNo=${encodeURIComponent(r.registrationNo)}`
            : null,
          certificateDownloadUrl:
            event.certificateDownloadEnabled && r.certificateIssued
              ? `/api/public/events/${encodeURIComponent(event.slug)}/certificate?nisn=${encodeURIComponent(nisn)}&regNo=${encodeURIComponent(r.registrationNo)}`
              : null,
          members: r.members,
          registeredAt: r.createdAt.toISOString(),
        };
      }),
      ...asMember.map((m) => {
        const r = m.registration;
        const allowProof = canDownload(r);
        const canDownloadCert = Boolean(event.certificateDownloadEnabled && m.certificateIssued);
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
          feeAmount: r.branch.feeAmount,
          reviewNote: r.reviewNote,
          awardLabel: r.awardLabel,
          certificateIssued: Boolean(m.certificateIssued),
          certificateAvailable: canDownloadCert,
          certificateNumber: m.certificateIssued ? m.certificateNumber : '',
          proofDownloadUrl: allowProof
            ? `/api/public/events/${encodeURIComponent(event.slug)}/proof?nisn=${encodeURIComponent(nisn)}&regNo=${encodeURIComponent(r.registrationNo)}`
            : null,
          certificateDownloadUrl: canDownloadCert
            ? `/api/public/events/${encodeURIComponent(event.slug)}/certificate?nisn=${encodeURIComponent(nisn)}&regNo=${encodeURIComponent(r.registrationNo)}`
            : null,
          members: r.members,
          registeredAt: r.createdAt.toISOString(),
        };
      }),
    ];

    return NextResponse.json({
      found: items.length > 0,
      items,
    });
  } catch (err) {
    console.error('Public event lookup error:', err);
    return NextResponse.json({ error: 'Gagal memeriksa data NISN.' }, { status: 500 });
  }
}
