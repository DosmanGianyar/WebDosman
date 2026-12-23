import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireEventAdmin } from '@/lib/auth';
import {
  csvEscape,
  generateMoodleCohortId,
  generateMoodlePassword,
  generateMoodleUsername,
  splitFullNameForMoodle,
} from '@/lib/competitionEvents';

const SIMPLE_EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Export CSV akun peserta TERVERIFIKASI siap langsung di-upload ke Moodle
 * (Site Administration -> Users -> Accounts -> Upload users) lengkap dengan `cohort1` per cabang lomba.
 */
export async function GET(
  req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const auth = await requireEventAdmin(slug);
  if (!auth) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const { searchParams } = new URL(req.url);
  const branchIdParam = Number(searchParams.get('branchId') || 0);

  const event = await prisma.competitionEvent.findUnique({
    where: { id: auth.event.id },
    select: { id: true, slug: true, name: true, year: true },
  });
  if (!event) return NextResponse.json({ error: 'Not Found' }, { status: 404 });

  const where: Record<string, unknown> = {
    eventId: event.id,
    status: 'verified',
  };
  if (Number.isInteger(branchIdParam) && branchIdParam > 0) {
    where.branchId = branchIdParam;
  }

  const rows = await prisma.competitionRegistration.findMany({
    where,
    orderBy: [{ branchId: 'asc' }, { createdAt: 'asc' }],
    include: {
      branch: {
        select: { code: true, name: true, level: true, participantType: true },
      },
    },
  });

  // Format header resmi Moodle Upload Users CSV (UTF-8 tanpa BOM agar langsung dikenali Moodle)
  const headers = [
    'username',
    'password',
    'firstname',
    'lastname',
    'email',
    'idnumber',
    'institution',
    'department',
    'cohort1',
  ];

  const usedEmails = new Set<string>();
  const lines = [headers.join(',')];

  for (const r of rows) {
    let username = r.moodleUsername;
    let password = r.moodlePassword;
    let cohort = r.moodleCohort;

    // Backfill otomatis jika peserta terverifikasi sebelum fitur Moodle aktif
    if (!username || !password || !cohort) {
      username = username || generateMoodleUsername(event.slug, r.branch.code, r.nisn);
      password = password || generateMoodlePassword();
      cohort =
        cohort ||
        generateMoodleCohortId(event.slug, event.year, r.branch.code, r.branch.level);
      await prisma.competitionRegistration.update({
        where: { id: r.id },
        data: {
          moodleUsername: username,
          moodlePassword: password,
          moodleCohort: cohort,
        },
      });
    }

    const displayName =
      r.branch.participantType === 'tim' && r.teamName
        ? `${r.teamName} (${r.fullName})`
        : r.fullName;
    const { firstname, lastname } = splitFullNameForMoodle(
      displayName,
      r.schoolName || r.branch.code
    );

    const rawEmail = String(r.email || '').trim().toLowerCase();
    let moodleEmail =
      SIMPLE_EMAIL_RE.test(rawEmail) && !usedEmails.has(rawEmail)
        ? rawEmail
        : `${username}@${event.slug}.sman1-gianyar.sch.id`;
    if (usedEmails.has(moodleEmail)) {
      moodleEmail = `${username}.${r.id}@${event.slug}.sman1-gianyar.sch.id`;
    }
    usedEmails.add(moodleEmail);

    const cols = [
      username,
      password,
      firstname,
      lastname,
      moodleEmail,
      r.nisn,
      r.schoolName || '-',
      `${r.branch.name} (${r.branch.level})`,
      cohort,
    ];
    lines.push(cols.map(csvEscape).join(','));
  }

  const csvBody = lines.join('\r\n');
  return new NextResponse(csvBody, {
    status: 200,
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="moodle-users-${event.slug}-${event.year}.csv"`,
      'Cache-Control': 'private, no-store',
      'X-Robots-Tag': 'noindex, nofollow',
    },
  });
}
