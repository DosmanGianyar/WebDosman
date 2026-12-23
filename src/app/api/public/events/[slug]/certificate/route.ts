import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import {
  isValidNisn,
  normalizeNisn,
  parseCertificateLayout,
} from '@/lib/competitionEvents';
import { generateCertificatePdf } from '@/lib/certificatePdf';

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
    include: {
      certificateTemplates: { orderBy: [{ isDefault: 'desc' }, { id: 'asc' }] },
    },
  });
  if (!event || !event.isActive) {
    return NextResponse.json({ error: 'Kegiatan tidak ditemukan.' }, { status: 404 });
  }
  if (!event.certificateDownloadEnabled) {
    return NextResponse.json(
      { error: 'Unduh E-Sertifikat mandiri belum dibuka oleh panitia kegiatan.' },
      { status: 403 }
    );
  }

  const reg = await prisma.competitionRegistration.findFirst({
    where: {
      eventId: event.id,
      registrationNo: regNo,
      OR: [{ nisn }, { members: { some: { nisn } } }],
    },
    include: {
      branch: true,
      certificateTemplate: true,
      members: true,
    },
  });

  if (!reg) {
    return NextResponse.json({ error: 'Data peserta tidak ditemukan.' }, { status: 404 });
  }

  const matchedMember = reg.nisn === nisn ? null : reg.members.find((m) => m.nisn === nisn) || null;
  const isIssued = matchedMember ? matchedMember.certificateIssued : reg.certificateIssued;
  if (!isIssued) {
    return NextResponse.json(
      { error: 'E-Sertifikat untuk peserta ini belum diterbitkan oleh panitia.' },
      { status: 403 }
    );
  }

  const isWinner = Boolean(
    reg.awardLabel && reg.awardLabel.trim().toLowerCase() !== 'peserta'
  );
  const winnerTpl =
    event.certificateTemplates.find((t) => t.targetType === 'juara') || null;
  const participantTpl =
    event.certificateTemplates.find((t) => t.targetType === 'peserta') ||
    event.certificateTemplates.find((t) => t.isDefault && t.targetType !== 'juara') ||
    event.certificateTemplates.find((t) => t.isDefault) ||
    event.certificateTemplates[0] ||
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
  const code = matchedMember ? matchedMember.certificateCode : reg.certificateCode;
  const verifyUrl = code
    ? `${siteBase}/kegiatan/${encodeURIComponent(event.slug)}/verifikasi/${encodeURIComponent(code)}`
    : `${siteBase}/kegiatan/${encodeURIComponent(event.slug)}`;

  const issueDate =
    tpl?.issueDateText ||
    new Intl.DateTimeFormat('id-ID', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(new Date());

  const targetName = matchedMember ? matchedMember.fullName : reg.fullName;
  const certNumber =
    (matchedMember ? matchedMember.certificateNumber : reg.certificateNumber) || reg.registrationNo;

  const pdfBytes = await generateCertificatePdf({
    eventName: event.name,
    eventSlug: event.slug,
    eventYear: event.year,
    templateTargetType: tpl?.targetType || (isWinner ? 'juara' : 'peserta'),
    backgroundUrl: tpl?.backgroundUrl || '',
    pageSize: tpl?.pageSize || 'A4',
    orientation: tpl?.orientation || 'landscape',
    layout,
    values: {
      NAMA: targetName,
      NISN: nisn,
      NAMA_TIM: reg.teamName || '',
      ASAL_SEKOLAH: reg.schoolName || '',
      CABANG_LOMBA: reg.branch.name,
      PREDIKAT: reg.awardLabel || 'Peserta',
      NO_SERTIFIKAT: certNumber,
      TANGGAL: issueDate,
    },
    verifyUrl,
    verifyCode: code || '',
  });

  const safeName = targetName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .slice(0, 40);

  return new NextResponse(Buffer.from(pdfBytes), {
    status: 200,
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="sertifikat-${event.slug}-${safeName}.pdf"`,
      'Cache-Control': 'no-store',
    },
  });
}
