import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { isLocalFallbackMode, readLocalStore, writeLocalStore } from '@/lib/localStore';
import { canManageGlobalAdmin, requireAdmin } from '@/lib/auth';
import { getSiteSettings } from '@/lib/data';
import { parseOrgStructure, preserveSchoolOrgArchivesOnSave } from '@/lib/orgStructure';
import { parseStudentOrg, preserveStudentOrgArchivesOnSave } from '@/lib/studentOrg';

export async function GET() {
  const settings = await getSiteSettings();
  return NextResponse.json({ settings });
}

export async function PUT(req: Request) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (!canManageGlobalAdmin(admin.role, admin.unit, admin.externalRole)) {
    return NextResponse.json(
      { error: 'Hanya Pengelola Website Sekolah atau Super Admin yang dapat mengubah pengaturan website' },
      { status: 403 }
    );
  }

  try {
    const body = await req.json();
    const rawUpdates = (body.settings || body) as Record<string, unknown>;
    const updates: Record<string, string> = {};

    for (const [key, value] of Object.entries(rawUpdates)) {
      if (typeof value !== 'string' && typeof value !== 'number' && typeof value !== 'boolean') {
        continue;
      }
      updates[key] = String(value);
    }

    if (
      updates.osisStructureJson ||
      updates.mpkStructureJson ||
      updates.orgStructureJson
    ) {
      const currentSettings = await getSiteSettings();
      if (updates.osisStructureJson) {
        try {
          const prev = currentSettings.osisStructureJson
            ? parseStudentOrg(currentSettings.osisStructureJson, 'osis')
            : null;
          const next = parseStudentOrg(updates.osisStructureJson, 'osis');
          updates.osisStructureJson = JSON.stringify(
            preserveStudentOrgArchivesOnSave(prev, next)
          );
        } catch {
          // biarkan nilai mentah jika bukan JSON
        }
      }
      if (updates.mpkStructureJson) {
        try {
          const prev = currentSettings.mpkStructureJson
            ? parseStudentOrg(currentSettings.mpkStructureJson, 'mpk')
            : null;
          const next = parseStudentOrg(updates.mpkStructureJson, 'mpk');
          updates.mpkStructureJson = JSON.stringify(
            preserveStudentOrgArchivesOnSave(prev, next)
          );
        } catch {
          // biarkan nilai mentah jika bukan JSON
        }
      }
      if (updates.orgStructureJson) {
        try {
          const prev = currentSettings.orgStructureJson
            ? parseOrgStructure(currentSettings.orgStructureJson)
            : null;
          const next = parseOrgStructure(updates.orgStructureJson);
          updates.orgStructureJson = JSON.stringify(
            preserveSchoolOrgArchivesOnSave(prev, next)
          );
        } catch {
          // biarkan nilai mentah jika bukan JSON
        }
      }
    }

    if (isLocalFallbackMode()) {
      const store = readLocalStore();
      for (const [key, value] of Object.entries(updates)) {
        store.settings[key] = value;
      }
      writeLocalStore(store);
      const settings = await getSiteSettings();
      return NextResponse.json({ settings });
    }

    for (const [key, value] of Object.entries(updates)) {
      await prisma.siteSetting.upsert({
        where: { key },
        update: { value },
        create: { key, value },
      });
    }
    const settings = await getSiteSettings();
    return NextResponse.json({ settings });
  } catch (err) {
    console.error('Update settings error:', err);
    return NextResponse.json({ error: 'Gagal memperbarui pengaturan' }, { status: 500 });
  }
}
