import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { isLocalFallbackMode, readLocalStore, writeLocalStore } from '@/lib/localStore';
import { canManageEditorialAndOrgs, canManageGlobalAdmin, requireAdmin } from '@/lib/auth';
import { getSiteSettings } from '@/lib/data';
import { parseOrgStructure, preserveSchoolOrgArchivesOnSave } from '@/lib/orgStructure';
import { parseStudentOrg, preserveStudentOrgArchivesOnSave } from '@/lib/studentOrg';

export async function GET() {
  const [admin, settings] = await Promise.all([requireAdmin(), getSiteSettings()]);
  if (!admin) {
    const publicSettings: Record<string, string> = {};
    for (const [key, value] of Object.entries(settings)) {
      if (/backup|secret|token|password|apikey|tracerAutoVerify/i.test(key)) continue;
      publicSettings[key] = value;
    }
    return NextResponse.json({ settings: publicSettings });
  }
  return NextResponse.json({ settings });
}

export async function PUT(req: Request) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const isGlobal = canManageGlobalAdmin(admin.role, admin.unit, admin.externalRole);
  const canEditEditorial = canManageEditorialAndOrgs(admin.role, admin.unit, admin.externalRole);
  if (!isGlobal && !canEditEditorial) {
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

    // Admin Artikel hanya diizinkan menyimpan Struktur Organisasi (bukan pengaturan global lainnya)
    if (!isGlobal) {
      const allowedKeys = new Set(['orgStructureJson', 'osisStructureJson', 'mpkStructureJson']);
      const forbiddenKeys = Object.keys(updates).filter((k) => !allowedKeys.has(k));
      if (forbiddenKeys.length > 0 || Object.keys(updates).length === 0) {
        return NextResponse.json(
          { error: 'Admin Artikel hanya diizinkan mengubah Struktur Organisasi' },
          { status: 403 }
        );
      }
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
