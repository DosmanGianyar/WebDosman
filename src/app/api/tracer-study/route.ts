import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { isLocalFallbackMode, readLocalStore, writeLocalStore } from '@/lib/localStore';
import { requireAdmin } from '@/lib/auth';
import { canModerateAllContent } from '@/lib/roles';
import {
  buildTracerStats,
  normalizeModerationStatus,
  toAdminAlumniDTO,
  toPublicAlumniDTO,
  validateTracerPayload,
} from '@/lib/tracerStudy';
import {
  checkRateLimit,
  generateEditToken,
  getAllAlumniForAdmin,
  getClientIp,
  getVerifiedAlumniForPublic,
  hashEditToken,
} from '@/lib/tracerStudyServer';

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const wantAdmin = searchParams.get('admin') === '1';

  if (wantAdmin) {
    const admin = await requireAdmin();
    if (!admin) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    if (!canModerateAllContent(admin.role, admin.unit, admin.externalRole)) {
      return NextResponse.json(
        { error: 'Hanya Admin Sekolah atau Admin Artikel yang dapat mengelola Tracer Study.' },
        { status: 403 }
      );
    }

    const allRows = await getAllAlumniForAdmin();
    const items = allRows.map((row) => toAdminAlumniDTO(row));
    const counts = {
      total: items.length,
      pending: items.filter((i) => i.status === 'pending').length,
      verified: items.filter((i) => i.status === 'verified').length,
      rejected: items.filter((i) => i.status === 'rejected').length,
    };
    const verifiedRows = allRows.filter((row) => row.status === 'verified');
    const stats = buildTracerStats(verifiedRows);

    return NextResponse.json({ items, stats, counts });
  }

  const rawYear = searchParams.get('year');
  const parsedYear = rawYear && /^\d{4}$/.test(rawYear.trim()) ? Number(rawYear.trim()) : null;
  const statusFilter = (searchParams.get('status') || '').trim().toLowerCase();
  const q = (searchParams.get('q') || '').trim().toLowerCase();

  const verifiedRows = await getVerifiedAlumniForPublic();
  const stats = buildTracerStats(verifiedRows, parsedYear);

  let directory = verifiedRows.filter((row) => row.showInDirectory);
  if (parsedYear) {
    directory = directory.filter((row) => row.graduationYear === parsedYear);
  }
  if (statusFilter && statusFilter !== 'semua') {
    directory = directory.filter((row) => row.currentStatus.toLowerCase() === statusFilter);
  }
  if (q) {
    directory = directory.filter((row) => {
      const hay = [
        row.fullName,
        row.institutionName,
        row.majorOrRole,
        row.workSector,
        row.workInstitution || '',
        row.workRole || '',
        row.domicileCity,
        row.lastClass,
        String(row.graduationYear),
      ]
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    });
  }

  return NextResponse.json({
    stats,
    items: directory.map(toPublicAlumniDTO),
  });
}

export async function POST(req: Request) {
  try {
    const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    const admin = await requireAdmin();
    const isAdminCreate = Boolean(
      admin && canModerateAllContent(admin.role, admin.unit, admin.externalRole)
    );

    if (!isAdminCreate) {
      // Anti-spam honeypot
      if (String(body.website || body.hp || '').trim() !== '') {
        return NextResponse.json({ error: 'Permintaan tidak valid.' }, { status: 400 });
      }
      const ip = getClientIp(req);
      const rl = checkRateLimit(`tracer-submit:${ip}`, 5, 60 * 60 * 1000);
      if (!rl.allowed) {
        return NextResponse.json(
          { error: 'Terlalu banyak pengiriman dari perangkat ini. Silakan coba lagi 1 jam kemudian.' },
          { status: 429 }
        );
      }
    }

    const validated = validateTracerPayload(body, { isAdmin: isAdminCreate });
    if (!validated.ok) {
      return NextResponse.json({ error: validated.error }, { status: 400 });
    }
    const data = validated.data;
    const editToken = generateEditToken();
    const editTokenHash = hashEditToken(editToken);
    const initialStatus = isAdminCreate
      ? normalizeModerationStatus(body.status || 'verified')
      : 'pending';
    const reviewedBy =
      isAdminCreate && initialStatus === 'verified'
        ? admin?.name || admin?.username || 'Admin'
        : '';

    if (isLocalFallbackMode()) {
      const store = readLocalStore();
      const list = store.alumniTracers || [];
      if (!isAdminCreate) {
        const dup = list.find(
          (row) =>
            row.graduationYear === data.graduationYear &&
            (row.fullName.trim().toLowerCase() === data.fullName.toLowerCase() ||
              (data.phone && row.phone === data.phone))
        );
        if (dup) {
          return NextResponse.json(
            {
              error:
                'Data alumni dengan nama atau nomor WhatsApp yang sama pada tahun lulus tersebut sudah pernah dikirim. Gunakan fitur "Perbarui Data" dengan kode Anda atau hubungi admin sekolah.',
            },
            { status: 409 }
          );
        }
      }

      const now = new Date().toISOString();
      const record = {
        id: store.nextIds.alumniTracer ?? Math.max(1, ...list.map((i) => i.id + 1)),
        ...data,
        status: initialStatus,
        reviewNote: '',
        reviewedBy,
        reviewedAt: isAdminCreate && initialStatus === 'verified' ? now : null,
        editCode: editToken,
        editTokenHash,
        source: isAdminCreate ? 'admin' : 'form',
        createdAt: now,
        updatedAt: now,
      };
      store.alumniTracers = [record, ...list];
      store.nextIds.alumniTracer = record.id + 1;
      writeLocalStore(store);

      const yearCount = store.alumniTracers.filter(
        (row) => row.graduationYear === data.graduationYear && row.status !== 'rejected'
      ).length;

      return NextResponse.json(
        {
          id: record.id,
          status: record.status,
          graduationYear: record.graduationYear,
          yearCount,
          editToken,
          item: isAdminCreate ? toAdminAlumniDTO(record) : toPublicAlumniDTO(record),
        },
        { status: 201 }
      );
    }

    if (!isAdminCreate) {
      const sameYear = await prisma.alumniTracer.findMany({
        where: { graduationYear: data.graduationYear },
        select: { id: true, fullName: true, phone: true },
      });
      const dup = sameYear.find(
        (row) =>
          row.fullName.trim().toLowerCase() === data.fullName.toLowerCase() ||
          (data.phone && row.phone === data.phone)
      );
      if (dup) {
        return NextResponse.json(
          {
            error:
              'Data alumni dengan nama atau nomor WhatsApp yang sama pada tahun lulus tersebut sudah terdaftar. Gunakan menu "Perbarui Data" dengan kode pribadi Anda atau hubungi Admin/BK sekolah.',
          },
          { status: 409 }
        );
      }
    }

    const created = await prisma.alumniTracer.create({
      data: {
        ...data,
        status: initialStatus,
        reviewNote: '',
        reviewedBy,
        reviewedAt: isAdminCreate && initialStatus === 'verified' ? new Date() : null,
        editCode: editToken,
        editTokenHash,
        source: isAdminCreate ? 'admin' : 'form',
      },
    });

    const yearCount = await prisma.alumniTracer.count({
      where: {
        graduationYear: data.graduationYear,
        status: { not: 'rejected' },
      },
    });

    return NextResponse.json(
      {
        id: created.id,
        status: created.status,
        graduationYear: created.graduationYear,
        yearCount,
        editToken,
        item: isAdminCreate ? toAdminAlumniDTO(created) : toPublicAlumniDTO(created),
      },
      { status: 201 }
    );
  } catch (err) {
    console.error('Create tracer study error:', err);
    return NextResponse.json({ error: 'Gagal menyimpan data tracer study.' }, { status: 500 });
  }
}

export async function PATCH(req: Request) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (!canModerateAllContent(admin.role, admin.unit, admin.externalRole)) {
    return NextResponse.json(
      { error: 'Hanya Admin Sekolah atau Admin Artikel yang dapat memverifikasi Tracer Study.' },
      { status: 403 }
    );
  }

  try {
    const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    const nextStatus = normalizeModerationStatus(body.status || 'verified');
    const scope = typeof body.scope === 'string' ? body.scope.trim() : '';
    const onlyPending = body.onlyPending === true;
    const rawIds = Array.isArray(body.ids) ? body.ids : null;
    const reviewedBy = admin.name || admin.username || 'Admin';

    let ids: number[] = [];
    if (scope === 'all_pending') {
      // bulk update all rows with status === 'pending'
    } else if (rawIds !== null) {
      ids = Array.from(new Set(rawIds.map(Number).filter((n) => Number.isInteger(n) && n > 0)));
      if (ids.length === 0) {
        return NextResponse.json({ error: 'Tidak ada data alumni yang dipilih.' }, { status: 400 });
      }
    } else {
      return NextResponse.json({ error: 'Parameter verifikasi massal tidak valid.' }, { status: 400 });
    }

    if (isLocalFallbackMode()) {
      const store = readLocalStore();
      const list = store.alumniTracers || [];
      const idSet = new Set(ids);
      const now = new Date().toISOString();
      let updatedCount = 0;

      const updatedList = list.map((item) => {
        const matches =
          scope === 'all_pending'
            ? item.status === 'pending'
            : idSet.has(item.id) && (onlyPending ? item.status === 'pending' : item.status !== nextStatus);
        if (!matches) return item;
        updatedCount += 1;
        return {
          ...item,
          status: nextStatus,
          reviewedBy,
          reviewedAt: now,
          updatedAt: now,
        };
      });

      if (updatedCount > 0) {
        store.alumniTracers = updatedList;
        writeLocalStore(store);
      }

      return NextResponse.json({ ok: true, updatedCount, status: nextStatus });
    }

    const whereClause =
      scope === 'all_pending'
        ? { status: 'pending' }
        : {
            id: { in: ids },
            status: onlyPending ? 'pending' : { not: nextStatus },
          };

    const result = await prisma.alumniTracer.updateMany({
      where: whereClause,
      data: {
        status: nextStatus,
        reviewedBy,
        reviewedAt: new Date(),
      },
    });

    return NextResponse.json({ ok: true, updatedCount: result.count, status: nextStatus });
  } catch (err) {
    console.error('Bulk moderate tracer study error:', err);
    return NextResponse.json({ error: 'Gagal memproses verifikasi massal tracer study.' }, { status: 500 });
  }
}
