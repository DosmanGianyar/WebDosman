import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';
import { canManageEditorialAndOrgs } from '@/lib/roles';
import { matchesAnyUnit } from '@/lib/simak';
import { isLocalFallbackMode, readLocalStore, writeLocalStore } from '@/lib/localStore';
import { getSiteSettings } from '@/lib/data';
import {
  parseStudentOrg,
  preserveStudentOrgArchivesOnSave,
  type StudentOrgData,
} from '@/lib/studentOrg';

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

  const isGlobal = canManageEditorialAndOrgs(admin.role, admin.unit, admin.externalRole);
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

    // Validasi JSON & proteksi arsip masa bakti lama
    JSON.parse(raw);

    const settingKey = orgType === 'mpk' ? 'mpkStructureJson' : 'osisStructureJson';
    const currentSettings = await getSiteSettings();
    const previousRaw = currentSettings[settingKey];
    const previousParsed = previousRaw ? parseStudentOrg(previousRaw, orgType) : null;
    const incomingParsed = parseStudentOrg(raw, orgType);
    const protectedData: StudentOrgData = preserveStudentOrgArchivesOnSave(
      previousParsed,
      incomingParsed
    );
    const serialized = JSON.stringify(protectedData);

    if (isLocalFallbackMode()) {
      const store = readLocalStore();
      store.settings[settingKey] = serialized;
      writeLocalStore(store);
    } else {
      await prisma.siteSetting.upsert({
        where: { key: settingKey },
        update: { value: serialized },
        create: { key: settingKey, value: serialized },
      });
    }

    return NextResponse.json({ ok: true, serialized });
  } catch (err) {
    console.error(`PUT /api/student-org/${orgType} error:`, err);
    return NextResponse.json({ error: 'Gagal menyimpan struktur organisasi' }, { status: 500 });
  }
}
