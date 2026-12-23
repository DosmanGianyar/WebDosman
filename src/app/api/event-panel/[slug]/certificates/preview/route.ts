import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireEventAdmin } from '@/lib/auth';
import { parseCertificateLayout } from '@/lib/competitionEvents';
import { generateCertificatePdf } from '@/lib/certificatePdf';

export async function POST(
  req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const auth = await requireEventAdmin(slug);
  if (!auth) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  try {
    const body = await req.json();
    const layout = parseCertificateLayout(JSON.stringify(body.layout || {}));
    const evRow = await prisma.competitionEvent.findUnique({
      where: { id: auth.event.id },
      select: { year: true, logoUrl: true },
    });
    const eventYear = evRow?.year || new Date().getFullYear();
    const siteBase = (process.env.NEXT_PUBLIC_SITE_URL || 'https://sman1-gianyar.sch.id').replace(
      /\/+$/,
      ''
    );

    const pdfBytes = await generateCertificatePdf({
      eventName: auth.event.name,
      eventSlug: auth.event.slug,
      eventYear,
      eventLogoUrl: evRow?.logoUrl || '',
      templateTargetType: String(body.targetType || ''),
      backgroundUrl: String(body.backgroundUrl || ''),
      pageSize: 'A4',
      orientation: body.orientation === 'portrait' ? 'portrait' : 'landscape',
      layout,
      values: {
        NAMA: String(body.sampleName || 'Kadek Siska Putri Rahmayani'),
        NISN: '0091234567',
        NAMA_TIM: '',
        ASAL_SEKOLAH: String(body.sampleSchool || 'SMP Negeri 1 Gianyar'),
        CABANG_LOMBA: String(body.sampleBranch || 'Lomba Debat Bahasa Indonesia'),
        PREDIKAT: String(body.sampleAward || 'Peserta'),
        NO_SERTIFIKAT: `001/${String(body.numberPrefix || auth.event.slug.toUpperCase())}/SMAN1GYR/${eventYear}`,
        TANGGAL:
          String(body.issueDateText || '').trim() ||
          new Intl.DateTimeFormat('id-ID', {
            day: 'numeric',
            month: 'long',
            year: 'numeric',
          }).format(new Date()),
      },
      verifyUrl: `${siteBase}/kegiatan/${encodeURIComponent(auth.event.slug)}/verifikasi/CRT-CONTOH123`,
      verifyCode: 'CRT-CONTOH123',
    });

    return new NextResponse(Buffer.from(pdfBytes), {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `inline; filename="preview-sertifikat-${auth.event.slug}.pdf"`,
        'Cache-Control': 'no-store',
      },
    });
  } catch (err) {
    console.error('Certificate preview error:', err);
    return NextResponse.json({ error: 'Gagal membuat preview PDF sertifikat.' }, { status: 500 });
  }
}
