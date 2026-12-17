import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { isLocalFallbackMode, readLocalStore, writeLocalStore } from '@/lib/localStore';
import { requireAdmin } from '@/lib/auth';
import { canModerateAllContent } from '@/lib/roles';
import {
  normalizeModerationStatus,
  toAdminAlumniDTO,
  toPublicAlumniDTO,
  validateTracerPayload,
} from '@/lib/tracerStudy';
import { findDuplicateMatch } from '@/lib/tracerDuplicates';
import {
  generateEditToken,
  hashEditToken,
  verifyEditTokenHash,
} from '@/lib/tracerStudyServer';

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const numId = Number(id);
  if (!Number.isInteger(numId) || numId < 1) {
    return NextResponse.json({ error: 'ID data alumni tidak valid.' }, { status: 400 });
  }

  try {
    const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    const admin = await requireAdmin();
    const isAdminEditor = Boolean(
      admin && canModerateAllContent(admin.role, admin.unit, admin.externalRole)
    );
    const editToken = String(body.editToken || '').trim();

    if (!isAdminEditor && !editToken) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const isRegenerateCodeOnly =
      isAdminEditor && body.regenerateEditCode === true;

    const isStatusOnlyModeration =
      isAdminEditor &&
      body.status !== undefined &&
      body.fullName === undefined &&
      body.graduationYear === undefined;

    if (isLocalFallbackMode()) {
      const store = readLocalStore();
      const list = store.alumniTracers || [];
      const idx = list.findIndex((item) => item.id === numId);
      if (idx === -1) {
        return NextResponse.json({ error: 'Data alumni tidak ditemukan.' }, { status: 404 });
      }
      const existing = list[idx];

      if (!isAdminEditor && !verifyEditTokenHash(editToken, existing.editTokenHash)) {
        return NextResponse.json(
          { error: 'Kode pembaruan data tidak cocok atau tidak valid.' },
          { status: 403 }
        );
      }

      const now = new Date().toISOString();
      if (isRegenerateCodeOnly) {
        const nextCode = generateEditToken();
        const updated = {
          ...existing,
          editCode: nextCode,
          editTokenHash: hashEditToken(nextCode),
          updatedAt: now,
        };
        list[idx] = updated;
        store.alumniTracers = list;
        writeLocalStore(store);
        return NextResponse.json({
          item: toAdminAlumniDTO(updated, { includeEditCode: true }),
          editToken: nextCode,
        });
      }
      if (isStatusOnlyModeration) {
        const nextStatus = normalizeModerationStatus(body.status);
        const reviewNote =
          body.reviewNote !== undefined ? String(body.reviewNote || '').trim() : existing.reviewNote;
        const updated = {
          ...existing,
          status: nextStatus,
          reviewNote,
          reviewedBy: admin?.name || admin?.username || existing.reviewedBy,
          reviewedAt: now,
          updatedAt: now,
        };
        list[idx] = updated;
        store.alumniTracers = list;
        writeLocalStore(store);
        return NextResponse.json({ item: toAdminAlumniDTO(updated) });
      }

      const validated = validateTracerPayload(
        { ...existing, ...body },
        { isAdmin: isAdminEditor }
      );
      if (!validated.ok) {
        return NextResponse.json({ error: validated.error }, { status: 400 });
      }

      if (!isAdminEditor) {
        const dupMatch = findDuplicateMatch(validated.data, list, { excludeId: numId });
        if (dupMatch.kind === 'hard') {
          return NextResponse.json(
            {
              error: `${dupMatch.reason} Periksa kembali data Anda atau hubungi Admin/BK sekolah.`,
              code: 'DUPLICATE_ALUMNI',
            },
            { status: 409 }
          );
        }
      }

      const nextStatus = isAdminEditor
        ? normalizeModerationStatus(body.status ?? existing.status)
        : 'pending';
      const updated = {
        ...existing,
        ...validated.data,
        status: nextStatus,
        reviewNote:
          isAdminEditor && body.reviewNote !== undefined
            ? String(body.reviewNote || '').trim()
            : isAdminEditor
              ? existing.reviewNote
              : '',
        reviewedBy: isAdminEditor
          ? admin?.name || admin?.username || existing.reviewedBy
          : existing.reviewedBy,
        reviewedAt: isAdminEditor ? now : existing.reviewedAt,
        updatedAt: now,
      };
      list[idx] = updated;
      store.alumniTracers = list;
      writeLocalStore(store);

      return NextResponse.json({
        item: isAdminEditor ? toAdminAlumniDTO(updated) : toPublicAlumniDTO(updated),
        status: updated.status,
      });
    }

    const existing = await prisma.alumniTracer.findUnique({ where: { id: numId } });
    if (!existing) {
      return NextResponse.json({ error: 'Data alumni tidak ditemukan.' }, { status: 404 });
    }

    if (!isAdminEditor && !verifyEditTokenHash(editToken, existing.editTokenHash)) {
      return NextResponse.json(
        { error: 'Kode pembaruan data tidak cocok atau tidak valid.' },
        { status: 403 }
      );
    }

    if (isRegenerateCodeOnly) {
      const nextCode = generateEditToken();
      const updated = await prisma.alumniTracer.update({
        where: { id: numId },
        data: {
          editCode: nextCode,
          editTokenHash: hashEditToken(nextCode),
        },
      });
      return NextResponse.json({
        item: toAdminAlumniDTO(updated, { includeEditCode: true }),
        editToken: nextCode,
      });
    }

    if (isStatusOnlyModeration) {
      const nextStatus = normalizeModerationStatus(body.status);
      const reviewNote =
        body.reviewNote !== undefined ? String(body.reviewNote || '').trim() : existing.reviewNote;
      const updated = await prisma.alumniTracer.update({
        where: { id: numId },
        data: {
          status: nextStatus,
          reviewNote,
          reviewedBy: admin?.name || admin?.username || existing.reviewedBy,
          reviewedAt: new Date(),
        },
      });
      return NextResponse.json({ item: toAdminAlumniDTO(updated) });
    }

    const validated = validateTracerPayload(
      { ...existing, ...body },
      { isAdmin: isAdminEditor }
    );
    if (!validated.ok) {
      return NextResponse.json({ error: validated.error }, { status: 400 });
    }

    if (!isAdminEditor) {
      const activeRows = await prisma.alumniTracer.findMany({
        where: { status: { not: 'rejected' } },
        select: {
          id: true,
          fullName: true,
          graduationYear: true,
          phone: true,
          email: true,
          nisn: true,
          status: true,
        },
      });
      const dupMatch = findDuplicateMatch(validated.data, activeRows, { excludeId: numId });
      if (dupMatch.kind === 'hard') {
        return NextResponse.json(
          {
            error: `${dupMatch.reason} Periksa kembali data Anda atau hubungi Admin/BK sekolah.`,
            code: 'DUPLICATE_ALUMNI',
          },
          { status: 409 }
        );
      }
    }

    const nextStatus = isAdminEditor
      ? normalizeModerationStatus(body.status ?? existing.status)
      : 'pending';
    const updated = await prisma.alumniTracer.update({
      where: { id: numId },
      data: {
        ...validated.data,
        status: nextStatus,
        reviewNote:
          isAdminEditor && body.reviewNote !== undefined
            ? String(body.reviewNote || '').trim()
            : isAdminEditor
              ? existing.reviewNote
              : '',
        reviewedBy: isAdminEditor
          ? admin?.name || admin?.username || existing.reviewedBy
          : existing.reviewedBy,
        reviewedAt: isAdminEditor ? new Date() : existing.reviewedAt,
      },
    });

    return NextResponse.json({
      item: isAdminEditor ? toAdminAlumniDTO(updated) : toPublicAlumniDTO(updated),
      status: updated.status,
    });
  } catch (err) {
    console.error('Update tracer study error:', err);
    return NextResponse.json({ error: 'Gagal memperbarui data alumni.' }, { status: 500 });
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (!canModerateAllContent(admin.role, admin.unit, admin.externalRole)) {
    return NextResponse.json(
      { error: 'Hanya Admin Sekolah yang dapat menghapus data tracer study.' },
      { status: 403 }
    );
  }

  const { id } = await context.params;
  const numId = Number(id);
  if (!Number.isInteger(numId) || numId < 1) {
    return NextResponse.json({ error: 'ID data alumni tidak valid.' }, { status: 400 });
  }

  try {
    if (isLocalFallbackMode()) {
      const store = readLocalStore();
      const list = store.alumniTracers || [];
      const exists = list.some((item) => item.id === numId);
      if (!exists) {
        return NextResponse.json({ error: 'Data alumni tidak ditemukan.' }, { status: 404 });
      }
      store.alumniTracers = list.filter((item) => item.id !== numId);
      writeLocalStore(store);
      return NextResponse.json({ ok: true });
    }

    const deleted = await prisma.alumniTracer.deleteMany({ where: { id: numId } });
    if (deleted.count === 0) {
      return NextResponse.json({ error: 'Data alumni tidak ditemukan.' }, { status: 404 });
    }
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('Delete tracer study error:', err);
    return NextResponse.json({ error: 'Gagal menghapus data alumni.' }, { status: 500 });
  }
}
