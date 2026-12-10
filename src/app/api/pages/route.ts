import { NextResponse } from 'next/server';
import { canManageGlobalAdmin, requireAdmin } from '@/lib/auth';
import { getNavigationPages } from '@/lib/data';

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (!canManageGlobalAdmin(admin.role, admin.unit, admin.externalRole)) {
    return NextResponse.json(
      { error: 'Hanya Admin yang dapat mengakses dan mengedit halaman navigasi' },
      { status: 403 }
    );
  }

  const pages = await getNavigationPages();
  return NextResponse.json({ pages });
}
