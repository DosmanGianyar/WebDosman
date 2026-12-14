import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { prisma } from '@/lib/prisma';
import { canManageEditorialAndOrgs, requireAdmin } from '@/lib/auth';
import { getMenuTree, getSiteSettings, normalizeMenuTree } from '@/lib/data';
import { isLocalFallbackMode, readLocalStore, writeLocalStore } from '@/lib/localStore';

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (!canManageEditorialAndOrgs(admin.role, admin.unit, admin.externalRole)) {
    return NextResponse.json(
      { error: 'Hanya Admin yang dapat mengakses pengaturan navigasi' },
      { status: 403 }
    );
  }

  const settings = await getSiteSettings();
  const menus = getMenuTree(settings.navMenuJson);
  return NextResponse.json({ menus });
}

export async function PUT(req: Request) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (!canManageEditorialAndOrgs(admin.role, admin.unit, admin.externalRole)) {
    return NextResponse.json(
      { error: 'Hanya Admin yang dapat mengubah struktur menu navigasi' },
      { status: 403 }
    );
  }

  try {
    const body = await req.json();
    const normalized = normalizeMenuTree(body.menus);
    if (normalized.length === 0) {
      return NextResponse.json(
        { error: 'Minimal harus ada 1 menu utama pada navigasi' },
        { status: 400 }
      );
    }

    const serialized = JSON.stringify(normalized);

    if (isLocalFallbackMode()) {
      const store = readLocalStore();
      store.settings = store.settings || {};
      store.settings.navMenuJson = serialized;
      writeLocalStore(store);
    } else {
      await prisma.siteSetting.upsert({
        where: { key: 'navMenuJson' },
        update: { value: serialized },
        create: { key: 'navMenuJson', value: serialized },
      });
    }

    revalidatePath('/', 'layout');
    return NextResponse.json({ menus: normalized });
  } catch (err) {
    console.error('[api/menus] PUT error:', err);
    return NextResponse.json(
      { error: 'Gagal menyimpan struktur menu navigasi' },
      { status: 500 }
    );
  }
}
