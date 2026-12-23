import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireEventAdmin } from '@/lib/auth';
import {
  formatCertificateNumber,
  generateCertificateCode,
  parseAnswersMap,
} from '@/lib/competitionEvents';

export async function GET(
  req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const auth = await requireEventAdmin(slug);
  if (!auth) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const { searchParams } = new URL(req.url);
  const branchIdParam = Number(searchParams.get('branchId') || 0);
  const statusParam = String(searchParams.get('status') || '').trim();
  const q = String(searchParams.get('q') || '').trim().toLowerCase();

  const where: Record<string, unknown> = { eventId: auth.event.id };
  if (Number.isInteger(branchIdParam) && branchIdParam > 0) {
    where.branchId = branchIdParam;
  }
  if (['pending', 'verified', 'rejected'].includes(statusParam)) {
    where.status = statusParam;
  }

  const rows = await prisma.competitionRegistration.findMany({
    where,
    orderBy: { createdAt: 'desc' },
    include: {
      branch: {
        select: {
          id: true,
          code: true,
          name: true,
          level: true,
          participantType: true,
          feeAmount: true,
          winnersLocked: true,
        },
      },
      members: {
        orderBy: { memberOrder: 'asc' },
      },
    },
  });

  const filtered = q
    ? rows.filter((r) => {
        if (
          r.nisn.toLowerCase().includes(q) ||
          r.fullName.toLowerCase().includes(q) ||
          r.schoolName.toLowerCase().includes(q) ||
          r.registrationNo.toLowerCase().includes(q) ||
          r.teamName.toLowerCase().includes(q)
        ) {
          return true;
        }
        return r.members.some(
          (m) => m.nisn.toLowerCase().includes(q) || m.fullName.toLowerCase().includes(q)
        );
      })
    : rows;

  return NextResponse.json({
    registrations: filtered.map((r) => ({
      id: r.id,
      eventId: r.eventId,
      branchId: r.branchId,
      branch: r.branch,
      nisn: r.nisn,
      registrationNo: r.registrationNo,
      teamName: r.teamName,
      fullName: r.fullName,
      birthDate: r.birthDate,
      schoolName: r.schoolName,
      gradeLevel: r.gradeLevel,
      phone: r.phone,
      email: r.email,
      photoUrl: r.photoUrl,
      paymentProofUrl: r.paymentProofUrl,
      paymentStatus: r.paymentStatus,
      answers: parseAnswersMap(r.answersJson),
      status: r.status,
      reviewNote: r.reviewNote,
      reviewedBy: r.reviewedBy,
      reviewedAt: r.reviewedAt?.toISOString() || null,
      awardLabel: r.awardLabel,
      certificateNumber: r.certificateNumber,
      certificateCode: r.certificateCode,
      certificateIssued: r.certificateIssued,
      certificateIssuedAt: r.certificateIssuedAt?.toISOString() || null,
      certificateTemplateId: r.certificateTemplateId,
      moodleUsername: r.moodleUsername,
      moodlePassword: r.moodlePassword,
      moodleCohort: r.moodleCohort,
      createdAt: r.createdAt.toISOString(),
      members: r.members.map((m) => ({
        id: m.id,
        nisn: m.nisn,
        fullName: m.fullName,
        birthDate: m.birthDate,
        gradeLevel: m.gradeLevel,
        photoUrl: m.photoUrl,
        memberOrder: m.memberOrder,
        certificateNumber: m.certificateNumber,
        certificateCode: m.certificateCode,
        certificateIssued: m.certificateIssued,
      })),
    })),
  });
}

/**
 * Aksi massal pada pendaftar (mis. terbitkan sertifikat untuk semua peserta terverifikasi).
 */
export async function POST(
  req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const auth = await requireEventAdmin(slug);
  if (!auth) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  try {
    const body = await req.json();
    if (body.action !== 'issue_all_verified') {
      return NextResponse.json({ error: 'Aksi tidak dikenali.' }, { status: 400 });
    }

    const event = await prisma.competitionEvent.findUnique({
      where: { id: auth.event.id },
      include: {
        certificateTemplates: { orderBy: [{ isDefault: 'desc' }, { id: 'asc' }] },
      },
    });
    if (!event) return NextResponse.json({ error: 'Kegiatan tidak ditemukan.' }, { status: 404 });

    const requestedTplId = Number(body.templateId || 0);
    const defaultTpl =
      event.certificateTemplates.find((t) => t.id === requestedTplId) ||
      event.certificateTemplates.find((t) => t.isDefault) ||
      event.certificateTemplates[0] ||
      null;

    const prefix = defaultTpl?.numberPrefix || event.slug.toUpperCase().slice(0, 12);
    const verifiedRegs = await prisma.competitionRegistration.findMany({
      where: { eventId: auth.event.id, status: 'verified' },
      orderBy: [{ branchId: 'asc' }, { id: 'asc' }],
      include: {
        branch: { select: { code: true } },
        members: { orderBy: { memberOrder: 'asc' } },
      },
    });

    const seqByBranch = new Map<number, number>();
    let issuedRegs = 0;
    let issuedMembers = 0;
    const now = new Date();

    for (const reg of verifiedRegs) {
      const nextSeq = (seqByBranch.get(reg.branchId) || 0) + 1;
      seqByBranch.set(reg.branchId, nextSeq);

      const certNo =
        reg.certificateNumber ||
        formatCertificateNumber(prefix, reg.branch.code, event.year, nextSeq);
      const certCode = reg.certificateCode || generateCertificateCode();

      await prisma.competitionRegistration.update({
        where: { id: reg.id },
        data: {
          certificateNumber: certNo,
          certificateCode: certCode,
          certificateIssued: true,
          certificateIssuedAt: reg.certificateIssuedAt || now,
          certificateTemplateId: reg.certificateTemplateId || defaultTpl?.id || null,
        },
      });
      issuedRegs++;

      for (const m of reg.members) {
        const mSeq = (seqByBranch.get(reg.branchId) || 0) + 1;
        seqByBranch.set(reg.branchId, mSeq);
        await prisma.competitionTeamMember.update({
          where: { id: m.id },
          data: {
            certificateNumber:
              m.certificateNumber ||
              formatCertificateNumber(prefix, reg.branch.code, event.year, mSeq),
            certificateCode: m.certificateCode || generateCertificateCode(),
            certificateIssued: true,
            certificateIssuedAt: m.certificateIssuedAt || now,
          },
        });
        issuedMembers++;
      }
    }

    if (issuedRegs > 0 && !event.certificateDownloadEnabled) {
      await prisma.competitionEvent.update({
        where: { id: event.id },
        data: { certificateDownloadEnabled: true },
      });
    }

    return NextResponse.json({
      ok: true,
      issuedRegistrations: issuedRegs,
      issuedMembers,
      certificateDownloadEnabled: issuedRegs > 0 ? true : event.certificateDownloadEnabled,
    });
  } catch (err) {
    console.error('Bulk issue certificates error:', err);
    return NextResponse.json({ error: 'Gagal menerbitkan sertifikat massal.' }, { status: 500 });
  }
}
