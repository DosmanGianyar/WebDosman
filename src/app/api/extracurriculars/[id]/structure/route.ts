import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';
import { canManageGlobalAdmin } from '@/lib/roles';
import { matchesAnyUnit } from '@/lib/simak';
import { isLocalFallbackMode, readLocalStore, writeLocalStore } from '@/lib/localStore';
import { getExtracurricularById } from '@/lib/extracurriculars';

export async function PUT(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { id: rawId } = await context.params;
  const id = Number(rawId);
  if (!Number.isInteger(id) || id <= 0) {
    return NextResponse.json({ error: 'ID ekstrakurikuler tidak valid' }, { status: 400 });
  }

  const extra = await getExtracurricularById(id);
  if (!extra) {
    return NextResponse.json({ error: 'Ekstrakurikuler tidak ditemukan' }, { status: 404 });
  }

  const isGlobal = canManageGlobalAdmin(admin.role, admin.unit, admin.externalRole);
  const canEditScoped = matchesAnyUnit(admin.unit, extra.name);

  if (!isGlobal && !canEditScoped) {
    return NextResponse.json(
      { error: `Anda tidak memiliki izin mengubah bagan pengurus ${extra.name}.` },
      { status: 403 }
    );
  }

  try {
    const body = await req.json();
    const raw =
      typeof body.structureJson === 'string'
        ? body.structureJson
        : typeof body.data === 'object' && body.data !== null
          ? JSON.stringify(body.data)
          : '';

    if (!raw) {
      return NextResponse.json({ error: 'Data bagan tidak valid' }, { status: 400 });
    }

    JSON.parse(raw);

    if (isLocalFallbackMode()) {
      const store = readLocalStore();
      const list = store.extracurriculars || [];
      const idx = list.findIndex((e) => e.id === id);
      if (idx === -1) return NextResponse.json({ error: 'Data tidak ditemukan' }, { status: 404 });
      list[idx] = { ...list[idx], structureJson: raw, updatedAt: new Date().toISOString() };
      store.extracurriculars = list;
      writeLocalStore(store);
    } else {
      await prisma.extracurricularItem.update({
        where: { id },
        data: { structureJson: raw },
      });
    }

    return NextResponse.json({ ok: true, serialized: raw });
  } catch (err) {
    console.error(`PUT /api/extracurriculars/${id}/structure error:`, err);
    return NextResponse.json({ error: 'Gagal menyimpan bagan ekstrakurikuler' }, { status: 500 });
  }
}
