import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireEventAdmin } from '@/lib/auth';
import {
  DEFAULT_CERTIFICATE_LAYOUT,
  formatCertificateNumber,
  generateCertificateCode,
  parseCertificateLayout,
} from '@/lib/competitionEvents';

export async function GET(
  _req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const auth = await requireEventAdmin(slug);
  if (!auth) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const [branches, registrations] = await Promise.all([
    prisma.competitionBranch.findMany({
      where: { eventId: auth.event.id },
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
      select: {
        id: true,
        code: true,
        name: true,
        level: true,
        participantType: true,
        isActive: true,
        winnersLocked: true,
        winnersLockedAt: true,
        winnersLockedBy: true,
      },
    }),
    prisma.competitionRegistration.findMany({
      where: {
        eventId: auth.event.id,
        status: { not: 'rejected' },
      },
      orderBy: [{ fullName: 'asc' }],
      select: {
        id: true,
        branchId: true,
        registrationNo: true,
        nisn: true,
        fullName: true,
        teamName: true,
        schoolName: true,
        gradeLevel: true,
        photoUrl: true,
        status: true,
        awardLabel: true,
        certificateIssued: true,
        certificateNumber: true,
        members: {
          orderBy: { memberOrder: 'asc' },
          select: { id: true, nisn: true, fullName: true },
        },
      },
    }),
  ]);

  return NextResponse.json({
    isSupervisorMode: auth.isSupervisorMode,
    branches: branches.map((b) => ({
      ...b,
      winnersLockedAt: b.winnersLockedAt?.toISOString() || null,
    })),
    registrations,
  });
}

/**
 * Menyimpan penetapan daftar juara untuk satu cabang lomba.
 * - Pemenang terpilih otomatis diberi predikat Juara, dikaitkan ke Template Piagam Juara,
 *   dan diterbitkan E-Sertifikatnya (termasuk seluruh anggota tim bila beregu).
 * - Peserta yang dicabut dari daftar juara otomatis dikembalikan ke predikat "Peserta"
 *   dan dikaitkan kembali ke Template Sertifikat Peserta.
 */
export async function PUT(
  req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const auth = await requireEventAdmin(slug);
  if (!auth) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  try {
    const body = await req.json();
    const branchId = Number(body.branchId);
    if (!Number.isInteger(branchId) || branchId < 1) {
      return NextResponse.json({ error: 'Cabang lomba tidak valid.' }, { status: 400 });
    }

    const branch = await prisma.competitionBranch.findFirst({
      where: { id: branchId, eventId: auth.event.id },
    });
    if (!branch) {
      return NextResponse.json({ error: 'Cabang lomba tidak ditemukan.' }, { status: 404 });
    }

    // Jika cabang sudah dikunci, hanya Super Admin Web (isSupervisorMode) yang boleh mengubah
    if (branch.winnersLocked && !auth.isSupervisorMode) {
      return NextResponse.json(
        {
          error:
            'Perolehan juara pada cabang lomba ini sudah dikunci. Hanya Super Admin Web yang dapat mengubah atau membuka kunci.',
        },
        { status: 403 }
      );
    }

    const rawWinners = Array.isArray(body.winners) ? body.winners : [];
    const cleanedWinners: Array<{ registrationId: number; awardLabel: string }> = [];
    const seenRegIds = new Set<number>();

    for (const item of rawWinners) {
      const regId = Number(item?.registrationId);
      const awardLabel = String(item?.awardLabel || '').trim().slice(0, 120);
      if (!Number.isInteger(regId) || regId < 1 || !awardLabel) continue;
      if (awardLabel.toLowerCase() === 'peserta') continue;
      if (seenRegIds.has(regId)) {
        return NextResponse.json(
          { error: 'Satu peserta/tim tidak dapat dipilih pada dua peringkat juara sekaligus di cabang yang sama.' },
          { status: 400 }
        );
      }
      seenRegIds.add(regId);
      cleanedWinners.push({ registrationId: regId, awardLabel });
    }

    const event = await prisma.competitionEvent.findUnique({
      where: { id: auth.event.id },
      include: {
        certificateTemplates: { orderBy: [{ isDefault: 'desc' }, { id: 'asc' }] },
      },
    });
    if (!event) {
      return NextResponse.json({ error: 'Kegiatan tidak ditemukan.' }, { status: 404 });
    }

    // Pastikan template peserta & template juara tersedia untuk kegiatan ini
    const participantTpl =
      event.certificateTemplates.find((t) => t.targetType === 'peserta') ||
      event.certificateTemplates.find((t) => t.isDefault && t.targetType !== 'juara') ||
      event.certificateTemplates[0] ||
      null;

    let winnerTpl = event.certificateTemplates.find((t) => t.targetType === 'juara') || null;
    if (!winnerTpl) {
      const baseLayout = parseCertificateLayout(participantTpl?.layoutConfigJson);
      winnerTpl = await prisma.certificateTemplate.create({
        data: {
          eventId: event.id,
          name: `Piagam Juara ${event.name}`,
          targetType: 'juara',
          pageSize: 'A4',
          orientation: participantTpl?.orientation || 'landscape',
          numberPrefix: participantTpl?.numberPrefix || event.slug.toUpperCase().slice(0, 12),
          issueDateText: participantTpl?.issueDateText || '',
          isDefault: false,
          layoutConfigJson: JSON.stringify({
            ...DEFAULT_CERTIFICATE_LAYOUT,
            ...baseLayout,
            meta: {
              ...baseLayout.meta,
              titleText: 'PIAGAM PENGHARGAAN',
              themeAccent: 'emerald_gold',
            },
          }),
        },
      });
    }

    // Ambil seluruh pendaftaran aktif di cabang ini
    const branchRegs = await prisma.competitionRegistration.findMany({
      where: { eventId: event.id, branchId: branch.id },
      include: { members: { orderBy: { memberOrder: 'asc' } } },
    });
    const regById = new Map(branchRegs.map((r) => [r.id, r]));

    for (const w of cleanedWinners) {
      if (!regById.has(w.registrationId)) {
        return NextResponse.json(
          { error: 'Salah satu peserta yang dipilih tidak terdaftar pada cabang lomba ini.' },
          { status: 400 }
        );
      }
    }

    const now = new Date();
    const prefix = winnerTpl.numberPrefix || event.slug.toUpperCase().slice(0, 12);

    // 1. Kembalikan peserta yang sebelumnya juara tetapi sekarang tidak lagi di daftar juara -> "Peserta"
    for (const reg of branchRegs) {
      const wasWinner = reg.awardLabel.trim().toLowerCase() !== 'peserta';
      if (wasWinner && !seenRegIds.has(reg.id)) {
        await prisma.competitionRegistration.update({
          where: { id: reg.id },
          data: {
            awardLabel: 'Peserta',
            certificateTemplateId: participantTpl?.id || null,
          },
        });
      }
    }

    // 2. Tetapkan pemenang baru + terbitkan piagam juara otomatis untuk peserta & seluruh anggota tim
    for (let i = 0; i < cleanedWinners.length; i++) {
      const w = cleanedWinners[i];
      const reg = regById.get(w.registrationId)!;
      const certNo =
        reg.certificateNumber ||
        formatCertificateNumber(prefix, branch.code, event.year, reg.id);
      const certCode = reg.certificateCode || generateCertificateCode();

      await prisma.competitionRegistration.update({
        where: { id: reg.id },
        data: {
          awardLabel: w.awardLabel,
          certificateTemplateId: winnerTpl.id,
          certificateIssued: true,
          certificateIssuedAt: reg.certificateIssuedAt || now,
          certificateNumber: certNo,
          certificateCode: certCode,
        },
      });

      for (const m of reg.members) {
        await prisma.competitionTeamMember.update({
          where: { id: m.id },
          data: {
            certificateIssued: true,
            certificateIssuedAt: m.certificateIssuedAt || now,
            certificateCode: m.certificateCode || generateCertificateCode(),
            certificateNumber:
              m.certificateNumber ||
              formatCertificateNumber(prefix, branch.code, event.year, reg.id * 10 + m.memberOrder),
          },
        });
      }
    }

    // Kunci otomatis perolehan juara cabang setelah ditetapkan (kecuali Super Admin memilih tetap tidak dikunci saat kosong)
    const shouldLock = cleanedWinners.length > 0;
    await prisma.competitionBranch.update({
      where: { id: branch.id },
      data: shouldLock
        ? {
            winnersLocked: true,
            winnersLockedAt: now,
            winnersLockedBy: auth.session.name || auth.session.username,
          }
        : {
            winnersLocked: false,
            winnersLockedAt: null,
            winnersLockedBy: '',
          },
    });

    if (cleanedWinners.length > 0 && !event.certificateDownloadEnabled) {
      await prisma.competitionEvent.update({
        where: { id: event.id },
        data: { certificateDownloadEnabled: true },
      });
    }

    return NextResponse.json({
      ok: true,
      branchId: branch.id,
      savedWinnersCount: cleanedWinners.length,
      winnersLocked: shouldLock,
    });
  } catch (err) {
    console.error('Save event winners error:', err);
    return NextResponse.json({ error: 'Gagal menyimpan daftar juara.' }, { status: 500 });
  }
}

/**
 * Khusus Super Admin Web: membuka kunci atau mengunci ulang perolehan juara suatu cabang lomba.
 */
export async function PATCH(
  req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const auth = await requireEventAdmin(slug);
  if (!auth) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  if (!auth.isSupervisorMode) {
    return NextResponse.json(
      { error: 'Hanya Super Admin Web yang berhak membuka atau mengubah kunci perolehan juara.' },
      { status: 403 }
    );
  }

  try {
    const body = await req.json();
    const branchId = Number(body.branchId);
    const lock = Boolean(body.locked);
    if (!Number.isInteger(branchId) || branchId < 1) {
      return NextResponse.json({ error: 'Cabang lomba tidak valid.' }, { status: 400 });
    }

    const branch = await prisma.competitionBranch.findFirst({
      where: { id: branchId, eventId: auth.event.id },
    });
    if (!branch) {
      return NextResponse.json({ error: 'Cabang lomba tidak ditemukan.' }, { status: 404 });
    }

    const updated = await prisma.competitionBranch.update({
      where: { id: branch.id },
      data: lock
        ? {
            winnersLocked: true,
            winnersLockedAt: new Date(),
            winnersLockedBy: auth.session.name || auth.session.username,
          }
        : {
            winnersLocked: false,
            winnersLockedAt: null,
            winnersLockedBy: '',
          },
      select: {
        id: true,
        winnersLocked: true,
        winnersLockedAt: true,
        winnersLockedBy: true,
      },
    });

    return NextResponse.json({
      ok: true,
      branch: {
        ...updated,
        winnersLockedAt: updated.winnersLockedAt?.toISOString() || null,
      },
    });
  } catch (err) {
    console.error('Toggle winner lock error:', err);
    return NextResponse.json({ error: 'Gagal mengubah status kunci juara.' }, { status: 500 });
  }
}
