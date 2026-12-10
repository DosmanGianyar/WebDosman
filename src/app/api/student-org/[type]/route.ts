import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';
import { canManageGlobalAdmin } from '@/lib/roles';
import { matchesAnyUnit } from '@/lib/simak';
import { isLocalFallbackMode, readLocalStore, writeLocalStore } from '@/lib/localStore';

export async function PUT(
  req: Request,
  context: { params: Promise<{ type: string }> }
) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { type } = await context.params;
  const orgType = type === 'mpk' ? 'mpk' : type === 'osis' ? 'osis' : null;
  if (!orgType) {
    return NextResponse.json({ error: 'Tipe organisasi tidak valid' }, { status: 400 });
  }

  const isGlobal = canManageGlobalAdmin(admin.role, admin.unit, admin.externalRole);
  const canEditScoped = matchesAnyUnit(admin.unit, orgType.toUpperCase());

  if (!isGlobal && !canEditScoped) {
    return NextResponse.json(
      { error: `Hanya Admin, Ketua ${orgType.toUpperCase()}, atau Pengelola Konten ${orgType.toUpperCase()} yang dapat memperbarui bagan ini.` },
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
      return NextResponse.json({ error: 'Data struktur tidak valid' }, { status: 400 });
    }

    // Validasi JSON
    JSON.parse(raw);

    const settingKey = orgType === 'mpk' ? 'mpkStructureJson' : 'osisStructureJson';

    if (isLocalFallbackMode()) {
      const store = readLocalStore();
      store.settings[settingKey] = raw;
      writeLocalStore(store);
    } else {
      await prisma.siteSetting.upsert({
        where: { key: settingKey },
        update: { value: raw },
        create: { key: settingKey, value: raw },
      });
    }

    return NextResponse.json({ ok: true, serialized: raw });
  } catch (err) {
    console.error(`PUT /api/student-org/${orgType} error:`, err);
    return NextResponse.json({ error: 'Gagal menyimpan struktur organisasi' }, { status: 500 });
  }
}
