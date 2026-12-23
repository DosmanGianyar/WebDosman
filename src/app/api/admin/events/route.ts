import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { canManageGlobalAdmin, requireAdmin } from '@/lib/auth';
import { isLocalFallbackMode } from '@/lib/localStore';
import {
  DEFAULT_CERTIFICATE_LAYOUT,
  DEFAULT_CONTACT_INFO,
  DEFAULT_PAYMENT_CONFIG,
  MACDOS_STARTER_FORM_FIELDS,
  sanitizeEventSlug,
} from '@/lib/competitionEvents';

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (!canManageGlobalAdmin(admin.role, admin.unit, admin.externalRole)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }
  if (isLocalFallbackMode()) {
    return NextResponse.json(
      { error: 'Modul Kegiatan & Lomba membutuhkan koneksi database MySQL/MariaDB.' },
      { status: 503 }
    );
  }

  const events = await prisma.competitionEvent.findMany({
    orderBy: [{ year: 'desc' }, { createdAt: 'desc' }],
    include: {
      managers: {
        where: { role: 'admin_kegiatan' },
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          username: true,
          name: true,
          isActive: true,
          createdAt: true,
        },
      },
      _count: {
        select: {
          branches: true,
          registrations: true,
          certificateTemplates: true,
        },
      },
    },
  });

  return NextResponse.json({
    events: events.map((ev) => ({
      id: ev.id,
      slug: ev.slug,
      name: ev.name,
      tagline: ev.tagline,
      year: ev.year,
      isActive: ev.isActive,
      registrationOpen: ev.registrationOpen,
      registrationStart: ev.registrationStart?.toISOString() || null,
      registrationEnd: ev.registrationEnd?.toISOString() || null,
      allowMultiBranchPerNisn: ev.allowMultiBranchPerNisn,
      certificateDownloadEnabled: ev.certificateDownloadEnabled,
      createdAt: ev.createdAt.toISOString(),
      counts: ev._count,
      managers: ev.managers.map((m) => ({
        ...m,
        createdAt: m.createdAt.toISOString(),
      })),
    })),
  });
}

export async function POST(req: Request) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (!canManageGlobalAdmin(admin.role, admin.unit, admin.externalRole)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }
  if (isLocalFallbackMode()) {
    return NextResponse.json(
      { error: 'Modul Kegiatan & Lomba membutuhkan koneksi database MySQL/MariaDB.' },
      { status: 503 }
    );
  }

  try {
    const body = await req.json();
    const name = String(body.name || '').trim().slice(0, 191);
    const rawSlug = String(body.slug || name);
    const slug = sanitizeEventSlug(rawSlug);
    const tagline = String(body.tagline || '').trim().slice(0, 255);
    const yearNum = Number(body.year) || new Date().getFullYear();
    const year = Math.min(2100, Math.max(2020, Math.floor(yearNum)));
    const useMacdosStarter = body.useStarterPreset !== false;

    if (!name || name.length < 3) {
      return NextResponse.json(
        { error: 'Nama kegiatan minimal 3 karakter.' },
        { status: 400 }
      );
    }
    if (!slug || slug.length < 2) {
      return NextResponse.json(
        { error: 'Slug URL kegiatan tidak valid (gunakan huruf kecil, angka, dan tanda hubung).' },
        { status: 400 }
      );
    }

    const exists = await prisma.competitionEvent.findUnique({ where: { slug } });
    if (exists) {
      return NextResponse.json(
        { error: `Slug "${slug}" sudah digunakan kegiatan lain. Gunakan slug berbeda.` },
        { status: 409 }
      );
    }

    const created = await prisma.competitionEvent.create({
      data: {
        slug,
        name,
        tagline,
        year,
        isActive: true,
        registrationOpen: false,
        allowMultiBranchPerNisn: Boolean(body.allowMultiBranchPerNisn),
        requireParticipantPhoto: true,
        certificateDownloadEnabled: false,
        formSchemaJson: JSON.stringify(useMacdosStarter ? MACDOS_STARTER_FORM_FIELDS : []),
        paymentConfigJson: JSON.stringify(DEFAULT_PAYMENT_CONFIG),
        contactInfoJson: JSON.stringify(DEFAULT_CONTACT_INFO),
        certificateTemplates: {
          create: [
            {
              name: `Sertifikat Peserta ${name}`,
              targetType: 'peserta',
              pageSize: 'A4',
              orientation: 'landscape',
              layoutConfigJson: JSON.stringify({
                ...DEFAULT_CERTIFICATE_LAYOUT,
                meta: {
                  ...DEFAULT_CERTIFICATE_LAYOUT.meta,
                  titleText: 'SERTIFIKAT',
                  eventDisplayTitle: `${name.toUpperCase()} ${year}`,
                  themeAccent: 'navy_gold',
                },
              }),
              numberPrefix: slug.toUpperCase().replace(/-/g, '').slice(0, 16) || 'CERT',
              isDefault: true,
            },
            {
              name: `Piagam Juara ${name}`,
              targetType: 'juara',
              pageSize: 'A4',
              orientation: 'landscape',
              layoutConfigJson: JSON.stringify({
                ...DEFAULT_CERTIFICATE_LAYOUT,
                meta: {
                  ...DEFAULT_CERTIFICATE_LAYOUT.meta,
                  titleText: 'PIAGAM PENGHARGAAN',
                  eventDisplayTitle: `${name.toUpperCase()} ${year}`,
                  themeAccent: 'emerald_gold',
                },
              }),
              numberPrefix: slug.toUpperCase().replace(/-/g, '').slice(0, 16) || 'CERT',
              isDefault: false,
            },
          ],
        },
      },
      include: {
        managers: {
          where: { role: 'admin_kegiatan' },
          select: { id: true, username: true, name: true, isActive: true, createdAt: true },
        },
        _count: {
          select: { branches: true, registrations: true, certificateTemplates: true },
        },
      },
    });

    return NextResponse.json(
      {
        event: {
          id: created.id,
          slug: created.slug,
          name: created.name,
          tagline: created.tagline,
          year: created.year,
          isActive: created.isActive,
          registrationOpen: created.registrationOpen,
          registrationStart: null,
          registrationEnd: null,
          allowMultiBranchPerNisn: created.allowMultiBranchPerNisn,
          certificateDownloadEnabled: created.certificateDownloadEnabled,
          createdAt: created.createdAt.toISOString(),
          counts: created._count,
          managers: [],
        },
      },
      { status: 201 }
    );
  } catch (err) {
    console.error('Create competition event error:', err);
    return NextResponse.json({ error: 'Gagal membuat kegiatan baru.' }, { status: 500 });
  }
}
