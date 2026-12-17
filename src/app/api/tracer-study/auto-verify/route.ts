import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { canModerateAllContent } from '@/lib/roles';
import {
  getTracerAutoVerifyStatus,
  runTracerAutoVerifyCycle,
  setTracerAutoVerifyEnabled,
} from '@/lib/tracerAutoVerify';

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (!canModerateAllContent(admin.role, admin.unit, admin.externalRole)) {
    return NextResponse.json(
      { error: 'Hanya Admin Sekolah atau Admin Artikel yang dapat mengakses cron Tracer Study.' },
      { status: 403 }
    );
  }

  const status = await getTracerAutoVerifyStatus();
  return NextResponse.json(status);
}

export async function PUT(req: Request) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (!canModerateAllContent(admin.role, admin.unit, admin.externalRole)) {
    return NextResponse.json(
      { error: 'Hanya Admin Sekolah atau Admin Artikel yang dapat mengatur cron Tracer Study.' },
      { status: 403 }
    );
  }

  try {
    const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    if (typeof body.enabled !== 'boolean') {
      return NextResponse.json(
        { error: 'Parameter enabled (true/false) wajib diisi.' },
        { status: 400 }
      );
    }

    const actor = admin.name || admin.username || 'Admin';
    const status = await setTracerAutoVerifyEnabled(body.enabled, actor);
    return NextResponse.json({ ok: true, ...status });
  } catch (err) {
    console.error('Update tracer auto-verify cron error:', err);
    return NextResponse.json(
      { error: 'Gagal menyimpan pengaturan cron verifikasi.' },
      { status: 500 }
    );
  }
}

export async function POST() {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (!canModerateAllContent(admin.role, admin.unit, admin.externalRole)) {
    return NextResponse.json(
      { error: 'Hanya Admin Sekolah atau Admin Artikel yang dapat menjalankan cron Tracer Study.' },
      { status: 403 }
    );
  }

  try {
    const result = await runTracerAutoVerifyCycle({ source: 'manual' });
    if (result.skipped && result.reason === 'disabled') {
      return NextResponse.json(
        { error: 'Cron sedang nonaktif (OFF). Aktifkan tombol terlebih dahulu.' },
        { status: 400 }
      );
    }
    return NextResponse.json({
      ok: true,
      skipped: result.skipped,
      reason: result.reason,
      verifiedCount: result.verifiedCount,
      ...result.status,
    });
  } catch (err) {
    console.error('Manual run tracer auto-verify cron error:', err);
    return NextResponse.json(
      { error: 'Gagal menjalankan verifikasi otomatis.' },
      { status: 500 }
    );
  }
}
