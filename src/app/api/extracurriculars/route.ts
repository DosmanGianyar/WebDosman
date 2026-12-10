import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';
import { canManageGlobalAdmin } from '@/lib/roles';
import { isLocalFallbackMode, readLocalStore, writeLocalStore } from '@/lib/localStore';
import { getExtracurriculars } from '@/lib/extracurriculars';

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const activeOnly = searchParams.get('active') === '1';
  const items = await getExtracurriculars({ activeOnly });
  return NextResponse.json({ extracurriculars: items });
}

export async function POST(req: Request) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!canManageGlobalAdmin(admin.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  try {
    const body = await req.json();
    const name = String(body.name || '').trim();
    const description = String(body.description || '').trim();
    const pembinaNames = String(body.pembinaNames || '').trim();
    const ketuaName = String(body.ketuaName || '').trim();
    const logoUrl = String(body.logoUrl || '').trim();
    const isActive = body.isActive !== false;
    const sortOrder = Number.isFinite(Number(body.sortOrder)) ? Math.round(Number(body.sortOrder)) : 0;

    if (!name) {
      return NextResponse.json({ error: 'Nama ekstrakurikuler wajib diisi' }, { status: 400 });
    }

    if (isLocalFallbackMode()) {
      const store = readLocalStore();
      const now = new Date().toISOString();
      const id =
        store.nextIds.extracurricular ??
        Math.max(1, ...(store.extracurriculars || []).map((e) => e.id + 1));
      const record = {
        id,
        name,
        description,
        pembinaNames,
        ketuaName,
        logoUrl,
        simakId: null,
        simakLogoKey: '',
        isActive,
        sortOrder,
        lastSyncedAt: null,
        createdAt: now,
        updatedAt: now,
      };
      store.extracurriculars = [...(store.extracurriculars || []), record];
      store.nextIds.extracurricular = id + 1;
      writeLocalStore(store);
      return NextResponse.json({ extracurricular: record }, { status: 201 });
    }

    const created = await prisma.extracurricularItem.create({
      data: {
        name,
        description,
        pembinaNames,
        ketuaName,
        logoUrl,
        isActive,
        sortOrder,
      },
    });

    return NextResponse.json(
      {
        extracurricular: {
          ...created,
          lastSyncedAt: created.lastSyncedAt ? created.lastSyncedAt.toISOString() : null,
          createdAt: created.createdAt.toISOString(),
          updatedAt: created.updatedAt.toISOString(),
        },
      },
      { status: 201 }
    );
  } catch (err) {
    console.error('POST /api/extracurriculars error:', err);
    return NextResponse.json({ error: 'Gagal menyimpan ekstrakurikuler' }, { status: 500 });
  }
}
