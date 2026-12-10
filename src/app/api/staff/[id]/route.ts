import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';
import { canManageGlobalAdmin } from '@/lib/roles';
import { isLocalFallbackMode, readLocalStore, writeLocalStore } from '@/lib/localStore';
import type { StaffCategory, StaffStatus } from '@/lib/staff';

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
    const category: StaffCategory | undefined =
      body.category === 'guru' || body.category === 'pegawai' ? body.category : undefined;
    const subject = body.subject !== undefined ? String(body.subject).trim() : undefined;
    const servicePeriod =
      body.servicePeriod !== undefined ? String(body.servicePeriod).trim() : undefined;
    const photoUrl = body.photoUrl !== undefined ? String(body.photoUrl).trim() : undefined;
    const status: StaffStatus | undefined =
      body.status === 'aktif' || body.status === 'pensiun' || body.status === 'mutasi'
        ? body.status
        : undefined;
    const sortOrder =
      body.sortOrder !== undefined && Number.isFinite(Number(body.sortOrder))
        ? Math.round(Number(body.sortOrder))
        : undefined;

    if (name !== undefined && !name) {
      return NextResponse.json({ error: 'Nama tidak boleh kosong' }, { status: 400 });
    }

    if (isLocalFallbackMode()) {
      const store = readLocalStore();
      const list = store.staffProfiles || [];
      const idx = list.findIndex((s) => s.id === id);
      if (idx === -1) return NextResponse.json({ error: 'Data tidak ditemukan' }, { status: 404 });

      const current = list[idx];
      const now = new Date().toISOString();
      const nextStatus = status ?? current.status;
      const updated = {
        ...current,
        ...(name !== undefined ? { name } : {}),
        ...(category !== undefined ? { category } : {}),
        ...(subject !== undefined ? { subject } : {}),
        ...(servicePeriod !== undefined ? { servicePeriod } : {}),
        ...(photoUrl !== undefined ? { photoUrl } : {}),
        ...(sortOrder !== undefined ? { sortOrder } : {}),
        status: nextStatus,
        retiredAt:
          nextStatus === 'aktif'
            ? null
            : current.retiredAt || now,
        updatedAt: now,
      };
      list[idx] = updated;
      store.staffProfiles = list;
      writeLocalStore(store);
      return NextResponse.json({ staff: updated });
    }

    const existing = await prisma.staffProfile.findUnique({ where: { id } });
    if (!existing) {
      return NextResponse.json({ error: 'Data tidak ditemukan' }, { status: 404 });
    }

    const currentStatus: StaffStatus =
      existing.status === 'pensiun' ? 'pensiun' : existing.status === 'mutasi' ? 'mutasi' : 'aktif';
    const nextStatus = status ?? currentStatus;
    const updated = await prisma.staffProfile.update({
      where: { id },
      data: {
        ...(name !== undefined ? { name } : {}),
        ...(category !== undefined ? { category } : {}),
        ...(subject !== undefined ? { subject } : {}),
        ...(servicePeriod !== undefined ? { servicePeriod } : {}),
        ...(photoUrl !== undefined ? { photoUrl } : {}),
        ...(sortOrder !== undefined ? { sortOrder } : {}),
        status: nextStatus,
        retiredAt:
          nextStatus === 'aktif'
            ? null
            : existing.retiredAt || new Date(),
      },
    });

    return NextResponse.json({
      staff: {
        ...updated,
        retiredAt: updated.retiredAt ? updated.retiredAt.toISOString() : null,
        lastSyncedAt: updated.lastSyncedAt ? updated.lastSyncedAt.toISOString() : null,
        createdAt: updated.createdAt.toISOString(),
        updatedAt: updated.updatedAt.toISOString(),
      },
    });
  } catch (err) {
    console.error('PATCH /api/staff/[id] error:', err);
    return NextResponse.json({ error: 'Gagal memperbarui data' }, { status: 500 });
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
      const before = (store.staffProfiles || []).length;
      store.staffProfiles = (store.staffProfiles || []).filter((s) => s.id !== id);
      if (store.staffProfiles.length === before) {
        return NextResponse.json({ error: 'Data tidak ditemukan' }, { status: 404 });
      }
      writeLocalStore(store);
      return NextResponse.json({ ok: true });
    }

    await prisma.staffProfile.delete({ where: { id } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('DELETE /api/staff/[id] error:', err);
    return NextResponse.json({ error: 'Gagal menghapus data' }, { status: 500 });
  }
}
