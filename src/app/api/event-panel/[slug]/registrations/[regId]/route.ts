import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireEventAdmin } from '@/lib/auth';
import {
  formatCertificateNumber,
  generateCertificateCode,
  generateMoodleCohortId,
  generateMoodlePassword,
  generateMoodleUsername,
  isValidBirthDate,
  normalizeBirthDate,
} from '@/lib/competitionEvents';

export async function PATCH(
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

  const existing = await prisma.competitionRegistration.findFirst({
    where: { id, eventId: auth.event.id },
    include: {
      branch: { select: { code: true, level: true, winnersLocked: true } },
      event: {
        select: {
          id: true,
          year: true,
          slug: true,
          certificateDownloadEnabled: true,
          certificateTemplates: { orderBy: [{ isDefault: 'desc' }, { id: 'asc' }] },
        },
      },
      members: { orderBy: { memberOrder: 'asc' } },
    },
  });
  if (!existing) {
    return NextResponse.json({ error: 'Data pendaftar tidak ditemukan.' }, { status: 404 });
  }

  try {
    const body = await req.json();
    const data: Record<string, unknown> = {};

    const isLockedForNonSuper = existing.branch.winnersLocked && !auth.isSupervisorMode;
    const isExistingWinner = existing.awardLabel.trim().toLowerCase() !== 'peserta';

    if (['pending', 'verified', 'rejected'].includes(body.status)) {
      if (isLockedForNonSuper && isExistingWinner && body.status !== 'verified') {
        return NextResponse.json(
          {
            error:
              'Status pemenang pada cabang yang sudah dikunci tidak dapat diubah oleh Admin Kegiatan. Hubungi Super Admin Web.',
          },
          { status: 403 }
        );
      }
      data.status = body.status;
      data.reviewedBy = auth.session.name || auth.session.username;
      data.reviewedAt = new Date();
      // Otomatis buatkan kredensial Moodle & Cohort saat peserta diverifikasi
      if (body.status === 'verified') {
        if (!existing.moodleUsername) {
          data.moodleUsername = generateMoodleUsername(
            existing.event.slug,
            existing.branch.code,
            existing.nisn
          );
        }
        if (!existing.moodlePassword) {
          data.moodlePassword = generateMoodlePassword();
        }
        if (!existing.moodleCohort) {
          data.moodleCohort = generateMoodleCohortId(
            existing.event.slug,
            existing.event.year,
            existing.branch.code,
            existing.branch.level
          );
        }
      }
    }
    if (['free', 'unpaid', 'pending', 'verified', 'rejected'].includes(body.paymentStatus)) {
      data.paymentStatus = body.paymentStatus;
    }
    if (typeof body.reviewNote === 'string') {
      data.reviewNote = body.reviewNote.trim().slice(0, 1000);
    }
    if (typeof body.awardLabel === 'string' && body.awardLabel.trim()) {
      const nextAward = body.awardLabel.trim().slice(0, 120);
      if (isLockedForNonSuper && nextAward !== existing.awardLabel) {
        return NextResponse.json(
          {
            error:
              'Perolehan juara pada cabang ini sudah dikunci. Hanya Super Admin Web yang dapat mengubah predikat juara.',
          },
          { status: 403 }
        );
      }
      data.awardLabel = nextAward;
    }
    if (typeof body.fullName === 'string' && body.fullName.trim().length >= 2) {
      data.fullName = body.fullName.trim().slice(0, 191);
    }
    if (typeof body.birthDate === 'string' && body.birthDate.trim()) {
      const normalizedDob = normalizeBirthDate(body.birthDate);
      if (isValidBirthDate(normalizedDob)) {
        data.birthDate = normalizedDob;
      }
    }
    if (typeof body.schoolName === 'string') {
      data.schoolName = body.schoolName.trim().slice(0, 191);
    }
    if (typeof body.teamName === 'string') {
      data.teamName = body.teamName.trim().slice(0, 191);
    }
    if (body.certificateTemplateId !== undefined) {
      const tid = Number(body.certificateTemplateId);
      const nextTplId = tid || null;
      if (isLockedForNonSuper && isExistingWinner && nextTplId !== existing.certificateTemplateId) {
        return NextResponse.json(
          {
            error:
              'Template piagam pemenang pada cabang yang sudah dikunci tidak dapat diubah oleh Admin Kegiatan. Hubungi Super Admin Web.',
          },
          { status: 403 }
        );
      }
      if (!tid) {
        data.certificateTemplateId = null;
      } else {
        const ownsTpl = existing.event.certificateTemplates.some((t) => t.id === tid);
        if (ownsTpl) data.certificateTemplateId = tid;
      }
    }
    if (typeof body.certificateNumber === 'string' && body.certificateNumber.trim()) {
      data.certificateNumber = body.certificateNumber.trim().slice(0, 120);
    }

    const defaultTpl =
      existing.event.certificateTemplates.find((t) => t.isDefault) ||
      existing.event.certificateTemplates[0] ||
      null;

    if (typeof body.certificateIssued === 'boolean') {
      if (isLockedForNonSuper && isExistingWinner && body.certificateIssued === false) {
        return NextResponse.json(
          {
            error:
              'Piagam pemenang pada cabang yang sudah dikunci tidak dapat dicabut oleh Admin Kegiatan. Hubungi Super Admin Web.',
          },
          { status: 403 }
        );
      }
      data.certificateIssued = body.certificateIssued;
      if (body.certificateIssued) {
        const prefix = defaultTpl?.numberPrefix || existing.event.slug.toUpperCase().slice(0, 12);
        if (!existing.certificateNumber && !data.certificateNumber) {
          data.certificateNumber = formatCertificateNumber(
            prefix,
            existing.branch.code,
            existing.event.year,
            existing.id
          );
        }
        if (!existing.certificateCode) {
          data.certificateCode = generateCertificateCode();
        }
        if (!existing.certificateIssuedAt) {
          data.certificateIssuedAt = new Date();
        }
        if (!existing.certificateTemplateId && !data.certificateTemplateId && defaultTpl) {
          data.certificateTemplateId = defaultTpl.id;
        }
      }
    }

    const updated = await prisma.competitionRegistration.update({
      where: { id },
      data,
    });

    // Jika panitia menerbitkan sertifikat peserta, otomatis buka akses unduh E-Sertifikat publik
    if (body.certificateIssued === true && !existing.event.certificateDownloadEnabled) {
      await prisma.competitionEvent.update({
        where: { id: existing.event.id },
        data: { certificateDownloadEnabled: true },
      });
    }

    // Sinkronkan status penerbitan sertifikat untuk seluruh anggota tim jika beregu
    if (typeof body.certificateIssued === 'boolean' && existing.members.length > 0) {
      const prefix = defaultTpl?.numberPrefix || existing.event.slug.toUpperCase().slice(0, 12);
      const now = new Date();
      for (const m of existing.members) {
        await prisma.competitionTeamMember.update({
          where: { id: m.id },
          data: body.certificateIssued
            ? {
                certificateIssued: true,
                certificateIssuedAt: m.certificateIssuedAt || now,
                certificateCode: m.certificateCode || generateCertificateCode(),
                certificateNumber:
                  m.certificateNumber ||
                  formatCertificateNumber(
                    prefix,
                    existing.branch.code,
                    existing.event.year,
                    existing.id * 10 + m.memberOrder
                  ),
              }
            : { certificateIssued: false },
        });
      }
    }

    return NextResponse.json({ registration: updated });
  } catch (err) {
    console.error('Update registration error:', err);
    return NextResponse.json({ error: 'Gagal memperbarui data peserta.' }, { status: 500 });
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ slug: string; regId: string }> }
) {
  const { slug, regId } = await context.params;
  const auth = await requireEventAdmin(slug);
  if (!auth) return NextResponse.json({ error: 'Forbidden' }, { status: 403 });

  const id = Number(regId);
  if (!Number.isInteger(id) || id < 1) {
    return NextResponse.json({ error: 'ID pendaftar tidak valid.' }, { status: 400 });
  }

  const existing = await prisma.competitionRegistration.findFirst({
    where: { id, eventId: auth.event.id },
    include: { branch: { select: { winnersLocked: true } } },
  });
  if (!existing) {
    return NextResponse.json({ error: 'Data pendaftar tidak ditemukan.' }, { status: 404 });
  }

  if (
    existing.branch.winnersLocked &&
    existing.awardLabel.trim().toLowerCase() !== 'peserta' &&
    !auth.isSupervisorMode
  ) {
    return NextResponse.json(
      {
        error:
          'Data pemenang pada cabang yang sudah dikunci tidak dapat dihapus oleh Admin Kegiatan. Hubungi Super Admin Web.',
      },
      { status: 403 }
    );
  }

  await prisma.competitionRegistration.delete({ where: { id } });
  return NextResponse.json({ ok: true });
}
