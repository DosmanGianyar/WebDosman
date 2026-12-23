import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireEventAdmin } from '@/lib/auth';
import { parseCertificateLayout } from '@/lib/competitionEvents';
import { generateCertificatePdf } from '@/lib/certificatePdf';

export async function GET(
  req: Request,
  context: { params: Promise<{ slug: string; regId: string }> }
) {
  const { slug, regId } = await context.params;
  const auth = await requireEventAdmin(slug);
  if (!auth) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const id = Number(regId);
  if (!Number.isInteger(id) || id < 1) {
    return NextResponse.json({ error: 'ID pendaftar tidak valid.' }, { status: 400 });
  }

  const reg = await prisma.competitionRegistration.findFirst({
    where: { id, eventId: auth.event.id },
    include: {
      event: {
        include: {
          certificateTemplates: { orderBy: [{ isDefault: 'desc' }, { id: 'asc' }] },
        },
      },
      branch: true,
      certificateTemplate: true,
      members: true,
    },
  });
  if (!reg) {
    return NextResponse.json({ error: 'Pendaftar tidak ditemukan.' }, { status: 404 });
  }

  const { searchParams } = new URL(req.url);
  const memberId = Number(searchParams.get('memberId') || 0);
  const member = memberId ? reg.members.find((m) => m.id === memberId) : null;

  const isWinner = Boolean(
    reg.awardLabel && reg.awardLabel.trim().toLowerCase() !== 'peserta'
  );
  const winnerTpl =
    reg.event.certificateTemplates.find((t) => t.targetType === 'juara') || null;
  const participantTpl =
    reg.event.certificateTemplates.find((t) => t.targetType === 'peserta') ||
    reg.event.certificateTemplates.find((t) => t.isDefault && t.targetType !== 'juara') ||
    reg.event.certificateTemplates.find((t) => t.isDefault) ||
    reg.event.certificateTemplates[0] ||
    null;

  const tpl = isWinner
    ? (reg.certificateTemplate?.targetType === 'juara'
        ? reg.certificateTemplate
        : winnerTpl) ||
      reg.certificateTemplate ||
      participantTpl
    : (reg.certificateTemplate?.targetType === 'peserta'
        ? reg.certificateTemplate
        : null) ||
      participantTpl ||
      reg.certificateTemplate;

  const layout = parseCertificateLayout(tpl?.layoutConfigJson);
  const siteBase = (process.env.NEXT_PUBLIC_SITE_URL || 'https://sman1-gianyar.sch.id').replace(
    /\/+$/,
    ''
  );
  const code = member ? member.certificateCode || reg.certificateCode : reg.certificateCode;
  const verifyUrl = code
    ? `${siteBase}/kegiatan/${encodeURIComponent(reg.event.slug)}/verifikasi/${encodeURIComponent(code)}`
    : `${siteBase}/kegiatan/${encodeURIComponent(reg.event.slug)}`;

  const issueDate =
    tpl?.issueDateText ||
    new Intl.DateTimeFormat('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(new Date());

  const pdfBytes = await generateCertificatePdf({
    eventName: reg.event.name,
    eventSlug: reg.event.slug,
    eventYear: reg.event.year,
    eventLogoUrl: reg.event.logoUrl || '',
    templateTargetType: tpl?.targetType || (isWinner ? 'juara' : 'peserta'),
    backgroundUrl: tpl?.backgroundUrl || '',
    pageSize: tpl?.pageSize || 'A4',
    orientation: tpl?.orientation || 'landscape',
    layout,
    values: {
      NAMA: member ? member.fullName : reg.fullName,
      NISN: member ? member.nisn : reg.nisn,
      NAMA_TIM: reg.teamName || '',
      ASAL_SEKOLAH: reg.schoolName || '',
      CABANG_LOMBA: reg.branch.name,
      PREDIKAT: reg.awardLabel || 'Peserta',
      NO_SERTIFIKAT: (member ? member.certificateNumber : reg.certificateNumber) || reg.registrationNo,
      TANGGAL: issueDate,
    },
    verifyUrl,
    verifyCode: code || '',
  });

  const safeName = (member ? member.fullName : reg.fullName)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .slice(0, 40);

  return new NextResponse(Buffer.from(pdfBytes), {
    status: 200,
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="sertifikat-${reg.event.slug}-${safeName}.pdf"`,
      'Cache-Control': 'no-store',
    },
  });
}
