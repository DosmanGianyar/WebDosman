import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { isLocalFallbackMode, readLocalStore, writeLocalStore } from '@/lib/localStore';
import { canManageGlobalAdmin, requireAdmin } from '@/lib/auth';
import { getSiteSettings } from '@/lib/data';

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
    const updates = (body.settings || body) as Record<string, string>;

    if (isLocalFallbackMode()) {
      const store = readLocalStore();
      for (const [key, value] of Object.entries(updates)) {
        if (typeof value !== 'string' && typeof value !== 'number' && typeof value !== 'boolean') {
          continue;
        }
        store.settings[key] = String(value);
      }
      writeLocalStore(store);
      const settings = await getSiteSettings();
      return NextResponse.json({ settings });
    }

    for (const [key, value] of Object.entries(updates)) {
      if (typeof value !== 'string' && typeof value !== 'number' && typeof value !== 'boolean') continue;
      await prisma.siteSetting.upsert({
        where: { key },
        update: { value: String(value) },
        create: { key, value: String(value) },
      });
    }
    const settings = await getSiteSettings();
    return NextResponse.json({ settings });
  } catch (err) {
    console.error('Update settings error:', err);
    return NextResponse.json({ error: 'Gagal memperbarui pengaturan' }, { status: 500 });
  }
}
