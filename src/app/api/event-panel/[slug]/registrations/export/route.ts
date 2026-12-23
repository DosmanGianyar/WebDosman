import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireEventAdmin } from '@/lib/auth';
import {
  csvEscape,
  parseAnswersMap,
  parseFormSchema,
} from '@/lib/competitionEvents';

export async function GET(
  _req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const auth = await requireEventAdmin(slug);
  if (!auth) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const event = await prisma.competitionEvent.findUnique({
    where: { id: auth.event.id },
  });
  if (!event) return NextResponse.json({ error: 'Kegiatan tidak ditemukan.' }, { status: 404 });

  const schema = parseFormSchema(event.formSchemaJson).filter((f) => f.type !== 'section');
  const rows = await prisma.competitionRegistration.findMany({
    where: { eventId: auth.event.id },
    orderBy: [{ branchId: 'asc' }, { createdAt: 'asc' }],
    include: {
      branch: { select: { code: true, name: true, participantType: true, level: true } },
      members: { orderBy: { memberOrder: 'asc' } },
    },
  });

  const headers = [
    'No',
    'No Peserta',
    'NISN (Ketua/Peserta)',
    'Nama Lengkap',
    'Tanggal Lahir',
    'Cabang Lomba',
    'Kategori',
    'Jenjang',
    'Nama Tim',
    'Anggota Tim (NISN - Nama)',
    'Asal Sekolah',
    'Kelas',
    'No WhatsApp',
    'Email',
    'Status Verifikasi',
    'Status Pembayaran',
    'Predikat / Juara',
    'No Sertifikat',
    'Sertifikat Terbit',
    'Waktu Daftar',
    ...schema.map((f) => f.label),
  ];

  const lines: string[] = [headers.map(csvEscape).join(',')];
  rows.forEach((r, idx) => {
    const answers = parseAnswersMap(r.answersJson);
    const membersSummary = r.members.map((m) => `${m.nisn} - ${m.fullName}`).join(' | ');
    const cols = [
      idx + 1,
      r.registrationNo,
      `'${r.nisn}`,
      r.fullName,
      r.birthDate || '-',
      `${r.branch.name} (${r.branch.code})`,
      r.branch.participantType === 'tim' ? 'Tim/Beregu' : 'Individu',
      r.branch.level,
      r.teamName,
      membersSummary,
      r.schoolName,
      r.gradeLevel,
      r.phone,
      r.email,
      r.status,
      r.paymentStatus,
      r.awardLabel,
      r.certificateNumber,
      r.certificateIssued ? 'Ya' : 'Belum',
      r.createdAt.toISOString(),
      ...schema.map((f) => answers[f.id] ?? ''),
    ];
    lines.push(cols.map(csvEscape).join(','));
  });

  const csvBody = '\uFEFF' + lines.join('\r\n');
  return new NextResponse(csvBody, {
    status: 200,
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="peserta-${event.slug}-${new Date().toISOString().slice(0, 10)}.csv"`,
      'Cache-Control': 'no-store',
    },
  });
}
