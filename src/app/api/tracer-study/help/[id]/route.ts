import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { isLocalFallbackMode, readLocalStore, writeLocalStore } from '@/lib/localStore';
import { requireAdmin } from '@/lib/auth';
import { canModerateAllContent } from '@/lib/roles';

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (!canModerateAllContent(admin.role, admin.unit, admin.externalRole)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const { id } = await context.params;
  const numId = Number(id);
  if (!Number.isInteger(numId) || numId < 1) {
    return NextResponse.json({ error: 'ID tidak valid.' }, { status: 400 });
  }

  try {
    const body = (await req.json().catch(() => ({}))) as Record<string, unknown>;
    const rawStatus = String(body.status || '').trim().toLowerCase();
    const nextStatus =
      rawStatus === 'resolved' || rawStatus === 'code_sent' ? rawStatus : 'open';
    const isHandled = nextStatus === 'code_sent' || nextStatus === 'resolved';

    if (isLocalFallbackMode()) {
      const store = readLocalStore();
      const list = store.alumniHelpRequests || [];
      const idx = list.findIndex((i) => i.id === numId);
      if (idx === -1) return NextResponse.json({ error: 'Data tidak ditemukan.' }, { status: 404 });
      const now = new Date().toISOString();
      list[idx] = {
        ...list[idx],
        status: nextStatus,
        resolvedBy: isHandled ? admin.name || admin.username : '',
        resolvedAt: isHandled ? now : null,
        updatedAt: now,
      };
      store.alumniHelpRequests = list;
      writeLocalStore(store);
      return NextResponse.json({ ok: true, item: list[idx] });
    }

    const updated = await prisma.alumniHelpRequest.update({
      where: { id: numId },
      data: {
        status: nextStatus,
        resolvedBy: isHandled ? admin.name || admin.username : '',
        resolvedAt: isHandled ? new Date() : null,
      },
    });

    return NextResponse.json({ ok: true, item: updated });
  } catch (err) {
    console.error(`PATCH /api/tracer-study/help/${numId} error:`, err);
    return NextResponse.json({ error: 'Gagal memperbarui status bantuan.' }, { status: 500 });
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (!canModerateAllContent(admin.role, admin.unit, admin.externalRole)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const { id } = await context.params;
  const numId = Number(id);
  if (!Number.isInteger(numId) || numId < 1) {
    return NextResponse.json({ error: 'ID tidak valid.' }, { status: 400 });
  }

  try {
    if (isLocalFallbackMode()) {
      const store = readLocalStore();
      store.alumniHelpRequests = (store.alumniHelpRequests || []).filter((i) => i.id !== numId);
      writeLocalStore(store);
      return NextResponse.json({ ok: true });
    }

    await prisma.alumniHelpRequest.delete({ where: { id: numId } });
    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error(`DELETE /api/tracer-study/help/${numId} error:`, err);
    return NextResponse.json({ error: 'Gagal menghapus permintaan bantuan.' }, { status: 500 });
  }
}
