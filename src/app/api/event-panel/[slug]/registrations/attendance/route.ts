import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireEventAdmin } from '@/lib/auth';
import { parseContactInfo } from '@/lib/competitionEvents';
import {
  generateAttendancePdf,
  type AttendanceBranchSection,
  type AttendanceRowItem,
} from '@/lib/attendancePdf';

export async function GET(
  req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const auth = await requireEventAdmin(slug);
  if (!auth) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const url = new URL(req.url);
  const branchIdParam = url.searchParams.get('branchId');
  const statusParam = (url.searchParams.get('status') || 'verified').toLowerCase();
  const sortBy = (url.searchParams.get('sortBy') || 'regNo').toLowerCase();
  const roomName = (url.searchParams.get('room') || '').trim().slice(0, 120);
  const documentTitle = (url.searchParams.get('title') || 'DAFTAR HADIR PESERTA LOMBA')
    .trim()
    .slice(0, 120);
  const includeMembers = url.searchParams.get('includeMembers') !== '0';

  const branchId = branchIdParam ? Number(branchIdParam) : null;

  const event = await prisma.competitionEvent.findUnique({
    where: { id: auth.event.id },
  });
  if (!event) {
    return NextResponse.json({ error: 'Kegiatan tidak ditemukan.' }, { status: 404 });
  }

  const branches = await prisma.competitionBranch.findMany({
    where: {
      eventId: event.id,
      ...(branchId && Number.isInteger(branchId) ? { id: branchId } : {}),
    },
    orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
  });

  if (branches.length === 0) {
    return NextResponse.json({ error: 'Cabang lomba tidak ditemukan.' }, { status: 404 });
  }

  const statusWhere =
    statusParam === 'all'
      ? { not: 'rejected' }
      : statusParam === 'pending'
        ? 'pending'
        : 'verified';

  const statusLabel =
    statusParam === 'all'
      ? 'Terverifikasi & Pending'
      : statusParam === 'pending'
        ? 'Pending'
        : 'Terverifikasi';

  const registrations = await prisma.competitionRegistration.findMany({
    where: {
      eventId: event.id,
      branchId: { in: branches.map((b) => b.id) },
      status: statusWhere,
    },
    include: {
      members: { orderBy: { memberOrder: 'asc' } },
    },
    orderBy:
      sortBy === 'name'
        ? [{ fullName: 'asc' }, { registrationNo: 'asc' }]
        : sortBy === 'school'
          ? [{ schoolName: 'asc' }, { fullName: 'asc' }]
          : [{ registrationNo: 'asc' }, { createdAt: 'asc' }],
  });

  const regsByBranch = new Map<number, typeof registrations>();
  for (const r of registrations) {
    const list = regsByBranch.get(r.branchId) || [];
    list.push(r);
    regsByBranch.set(r.branchId, list);
  }

  const sections: AttendanceBranchSection[] = branches.map((b) => {
    const list = regsByBranch.get(b.id) || [];
    const rows: AttendanceRowItem[] = [];

    for (const r of list) {
      const isTeam = b.participantType === 'tim' || Boolean(r.teamName) || r.members.length > 0;
      rows.push({
        registrationNo: r.registrationNo,
        nisn: r.nisn,
        fullName: r.fullName,
        teamName: r.teamName,
        roleNote: isTeam ? 'Ketua Tim' : '',
        schoolName: r.schoolName,
        gradeLevel: r.gradeLevel,
        status: r.status,
      });

      if (includeMembers && r.members.length > 0) {
        for (const m of r.members) {
          rows.push({
            registrationNo: r.registrationNo,
            nisn: m.nisn,
            fullName: m.fullName,
            teamName: r.teamName,
            roleNote: `Anggota ${m.memberOrder}`,
            schoolName: r.schoolName,
            gradeLevel: m.gradeLevel || r.gradeLevel,
            status: r.status,
          });
        }
      }
    }

    return {
      branchCode: b.code,
      branchName: b.name,
      branchLevel: b.level,
      participantType: b.participantType,
      rows,
    };
  });

  const contact = parseContactInfo(event.contactInfoJson);
  const pdfBytes = await generateAttendancePdf({
    eventName: event.name,
    eventYear: event.year,
    eventTagline: event.tagline,
    eventDateText: contact.eventDateText,
    venue: contact.venue,
    roomName,
    documentTitle,
    statusLabel,
    sections,
  });

  const branchSuffix =
    branches.length === 1
      ? branches[0].code.toLowerCase().replace(/[^a-z0-9_-]/g, '')
      : 'semua-cabang';
  const fileName = `absensi-${event.slug}-${branchSuffix}-${new Date().toISOString().slice(0, 10)}.pdf`;

  return new NextResponse(Buffer.from(pdfBytes), {
    status: 200,
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `inline; filename="${fileName}"`,
      'Cache-Control': 'no-store',
    },
  });
}
