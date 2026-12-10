import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';
import { canManageGlobalAdmin } from '@/lib/roles';
import { isLocalFallbackMode, readLocalStore, writeLocalStore } from '@/lib/localStore';

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!canManageGlobalAdmin(admin.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const { id: rawId } = await context.params;
  const id = Number(rawId);
  if (!Number.isInteger(id) || id <= 0) {
    return NextResponse.json({ error: 'ID tidak valid' }, { status: 400 });
  }

  try {
    const body = await req.json();
    const name = body.name !== undefined ? String(body.name).trim() : undefined;
    const description = body.description !== undefined ? String(body.description).trim() : undefined;
    const pembinaNames =
      body.pembinaNames !== undefined ? String(body.pembinaNames).trim() : undefined;
    const ketuaName = body.ketuaName !== undefined ? String(body.ketuaName).trim() : undefined;
    const logoUrl = body.logoUrl !== undefined ? String(body.logoUrl).trim() : undefined;
    const isActive = typeof body.isActive === 'boolean' ? body.isActive : undefined;
    const sortOrder =
      body.sortOrder !== undefined && Number.isFinite(Number(body.sortOrder))
        ? Math.round(Number(body.sortOrder))
        : undefined;

    if (name !== undefined && !name) {
      return NextResponse.json({ error: 'Nama ekstrakurikuler tidak boleh kosong' }, { status: 400 });
    }

    if (isLocalFallbackMode()) {
      const store = readLocalStore();
      const list = store.extracurriculars || [];
      const idx = list.findIndex((e) => e.id === id);
      if (idx === -1) return NextResponse.json({ error: 'Data tidak ditemukan' }, { status: 404 });
      const updated = {
        ...list[idx],
        ...(name !== undefined ? { name } : {}),
        ...(description !== undefined ? { description } : {}),
        ...(pembinaNames !== undefined ? { pembinaNames } : {}),
        ...(ketuaName !== undefined ? { ketuaName } : {}),
        ...(logoUrl !== undefined ? { logoUrl } : {}),
        ...(isActive !== undefined ? { isActive } : {}),
        ...(sortOrder !== undefined ? { sortOrder } : {}),
        updatedAt: new Date().toISOString(),
      };
      list[idx] = updated;
      store.extracurriculars = list;
      writeLocalStore(store);
      return NextResponse.json({ extracurricular: updated });
    }

    const updated = await prisma.extracurricularItem.update({
      where: { id },
      data: {
        ...(name !== undefined ? { name } : {}),
        ...(description !== undefined ? { description } : {}),
        ...(pembinaNames !== undefined ? { pembinaNames } : {}),
        ...(ketuaName !== undefined ? { ketuaName } : {}),
        ...(logoUrl !== undefined ? { logoUrl } : {}),
        ...(isActive !== undefined ? { isActive } : {}),
        ...(sortOrder !== undefined ? { sortOrder } : {}),
      },
    });

    return NextResponse.json({
      extracurricular: {
        ...updated,
        lastSyncedAt: updated.lastSyncedAt ? updated.lastSyncedAt.toISOString() : null,
        createdAt: updated.createdAt.toISOString(),
        updatedAt: updated.updatedAt.toISOString(),
      },
    });
  } catch (err) {
    console.error('PATCH /api/extracurriculars/[id] error:', err);
    return NextResponse.json({ error: 'Gagal memperbarui ekstrakurikuler' }, { status: 500 });
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!canManageGlobalAdmin(admin.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const { id: rawId } = await context.params;
  const id = Number(rawId);
  if (!Number.isInteger(id) || id <= 0) {
    return NextResponse.json({ error: 'ID tidak valid' }, { status: 400 });
  }

  try {
    if (isLocalFallbackMode()) {
      const store = readLocalStore();
      const before = (store.extracurriculars || []).length;
      store.extracurriculars = (store.extracurriculars || []).filter((e) => e.id !== id);
      if (store.extracurriculars.length === before) {
        return NextResponse.json({ error: 'Data tidak ditemukan' }, { status: 404 });
      }
      writeLocalStore(store);
      return NextResponse.json({ ok: true });
    }

    await prisma.extracurricularItem.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('DELETE /api/extracurriculars/[id] error:', err);
    return NextResponse.json({ error: 'Gagal menghapus ekstrakurikuler' }, { status: 500 });
  }
}
