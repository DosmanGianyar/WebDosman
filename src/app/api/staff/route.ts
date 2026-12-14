import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';
import { canManageGlobalAdmin } from '@/lib/roles';
import { isLocalFallbackMode, readLocalStore, writeLocalStore } from '@/lib/localStore';
import { getStaffProfiles, type StaffCategory, type StaffStatus } from '@/lib/staff';
import { parsePositionOrder, parseRankGradeOrder, parseTmtDate } from '@/lib/duk';

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const categoryParam = searchParams.get('category');
  const statusParam = searchParams.get('status');

  const category: StaffCategory | undefined =
    categoryParam === 'guru' || categoryParam === 'pegawai' ? categoryParam : undefined;
  const status: StaffStatus | undefined =
    statusParam === 'aktif' || statusParam === 'pensiun' || statusParam === 'mutasi'
      ? statusParam
      : undefined;

  const staff = await getStaffProfiles({ category, status });
  return NextResponse.json({ staff });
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
    const category: StaffCategory = body.category === 'pegawai' ? 'pegawai' : 'guru';
    const subject = String(body.subject || '').trim();
    const servicePeriod = String(body.servicePeriod || '').trim();
    const photoUrl = String(body.photoUrl || '').trim();
    const status: StaffStatus =
      body.status === 'pensiun' ? 'pensiun' : body.status === 'mutasi' ? 'mutasi' : 'aktif';
    const sortOrder = Number.isFinite(Number(body.sortOrder)) ? Math.round(Number(body.sortOrder)) : 0;

    // --- Data DUK ---
    const rankGrade = String(body.rankGrade || '').trim();
    const rankGradeOrder = parseRankGradeOrder(rankGrade);
    const employmentStatus = String(body.employmentStatus || '').trim();
    const tmtDate = parseTmtDate(body.tmtDate);
    const position = String(body.position || '').trim();
    const positionOrder = parsePositionOrder(position, category);

    if (!name) {
      return NextResponse.json({ error: 'Nama wajib diisi' }, { status: 400 });
    }

    if (isLocalFallbackMode()) {
      const store = readLocalStore();
      const now = new Date().toISOString();
      const id = store.nextIds.staff ?? Math.max(1, ...(store.staffProfiles || []).map((s) => s.id + 1));
      const record = {
        id,
        name,
        category,
        subject,
        servicePeriod,
        photoUrl,
        status,
        source: 'manual' as const,
        simakUserId: null,
        simakPhotoKey: '',
        sortOrder,
        rankGrade,
        rankGradeOrder,
        employmentStatus,
        tmtDate: tmtDate ? tmtDate.toISOString() : null,
        position,
        positionOrder,
        retiredAt: status === 'aktif' ? null : now,
        lastSyncedAt: null,
        createdAt: now,
        updatedAt: now,
      };
      store.staffProfiles = [...(store.staffProfiles || []), record];
      store.nextIds.staff = id + 1;
      writeLocalStore(store);
      return NextResponse.json({ staff: record }, { status: 201 });
    }

    const created = await prisma.staffProfile.create({
      data: {
        name,
        category,
        subject,
        servicePeriod,
        photoUrl,
        status,
        source: 'manual',
        sortOrder,
        rankGrade,
        rankGradeOrder,
        employmentStatus,
        tmtDate,
        position,
        positionOrder,
        retiredAt: status === 'aktif' ? null : new Date(),
      },
    });

    return NextResponse.json(
      {
        staff: {
          ...created,
          tmtDate: created.tmtDate ? created.tmtDate.toISOString() : null,
          retiredAt: created.retiredAt ? created.retiredAt.toISOString() : null,
          lastSyncedAt: created.lastSyncedAt ? created.lastSyncedAt.toISOString() : null,
          createdAt: created.createdAt.toISOString(),
          updatedAt: created.updatedAt.toISOString(),
        },
      },
      { status: 201 }
    );
  } catch (err) {
    console.error('POST /api/staff error:', err);
    return NextResponse.json({ error: 'Gagal menyimpan data guru/pegawai' }, { status: 500 });
  }
}
