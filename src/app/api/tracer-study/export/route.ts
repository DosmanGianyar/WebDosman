import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { canModerateAllContent } from '@/lib/roles';
import {
  formatEducationHistorySummary,
  getStatusLabel,
  toAdminAlumniDTO,
} from '@/lib/tracerStudy';
import { escapeCsvCell, getAllAlumniForAdmin } from '@/lib/tracerStudyServer';

export async function GET(req: Request) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (!canModerateAllContent(admin.role, admin.unit, admin.externalRole)) {
    return NextResponse.json(
      { error: 'Hanya Admin Sekolah yang dapat mengekspor data Tracer Study.' },
      { status: 403 }
    );
  }

  const { searchParams } = new URL(req.url);
  const rawYear = searchParams.get('year');
  const parsedYear = rawYear && /^\d{4}$/.test(rawYear.trim()) ? Number(rawYear.trim()) : null;
  const activityStatus = (searchParams.get('status') || '').trim().toLowerCase();
  const moderation = (searchParams.get('moderation') || '').trim().toLowerCase();

  let rows = (await getAllAlumniForAdmin()).map((row) => toAdminAlumniDTO(row));
  if (parsedYear) {
    rows = rows.filter((r) => r.graduationYear === parsedYear);
  }
  if (activityStatus && activityStatus !== 'semua') {
    rows = rows.filter((r) => r.currentStatus === activityStatus);
  }
  if (moderation && moderation !== 'semua') {
    rows = rows.filter((r) => r.status === moderation);
  }

  const headers = [
    'No',
    'Nama Lengkap',
    'Status Alumni',
    'Tahun Lulus',
    'Tahun Masuk',
    'Kelas Terakhir',
    'NISN',
    'No WhatsApp',
    'Email',
    'Aktivitas Saat Ini',
    'Kampus / Instansi / Usaha',
    'Prodi / Jabatan',
    'Jenjang',
    'Jalur Masuk',
    'Bidang Pekerjaan',
    'Tempat Kerja (Kuliah & Kerja)',
    'Jabatan (Kuliah & Kerja)',
    'Riwayat Pendidikan Tinggi',
    'Wilayah Domisili',
    'Kota Domisili',
    'Rating Sekolah',
    'Testimoni',
    'Saran untuk Sekolah',
    'Tampil di Direktori',
    'Status Moderasi',
    'Diverifikasi Oleh',
    'Tanggal Input',
  ];

  const lines = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((r, idx) =>
      [
        idx + 1,
        r.fullName,
        r.alumniType === 'pindah' ? 'Pernah Bersekolah / Pindah' : 'Lulusan SMAN 1 Gianyar',
        r.graduationYear,
        r.entryYear ?? '',
        r.lastClass,
        r.nisn,
        r.phone,
        r.email,
        getStatusLabel(r.currentStatus),
        r.institutionName,
        r.majorOrRole,
        r.educationLevel,
        r.admissionPath,
        r.workSector,
        r.workInstitution,
        r.workRole,
        formatEducationHistorySummary(r.educationHistory),
        r.domicileRegion,
        r.domicileCity,
        r.schoolRating,
        r.testimonial,
        r.suggestion,
        r.showInDirectory ? 'Ya' : 'Tidak',
        r.status === 'verified' ? 'Terverifikasi' : r.status === 'rejected' ? 'Ditolak' : 'Menunggu Verifikasi',
        r.reviewedBy,
        r.createdAt ? new Date(r.createdAt).toLocaleDateString('id-ID') : '',
      ]
        .map(escapeCsvCell)
        .join(',')
    ),
  ];

  const csvBody = '\uFEFF' + lines.join('\r\n');
  const today = new Date().toISOString().slice(0, 10);

  return new NextResponse(csvBody, {
    status: 200,
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="tracer-study-sman1-gianyar-${today}.csv"`,
      'Cache-Control': 'no-store',
    },
  });
}
