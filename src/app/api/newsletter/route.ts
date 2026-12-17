import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { isLocalFallbackMode, readLocalStore, writeLocalStore } from '@/lib/localStore';
import { canManageGlobalAdmin, requireAdmin } from '@/lib/auth';
import { checkRateLimit, getClientIp } from '@/lib/tracerStudyServer';

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  if (!canManageGlobalAdmin(admin.role, admin.unit, admin.externalRole)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  if (isLocalFallbackMode()) {
    const subscribers = [...readLocalStore().subscribers].sort(
      (a, b) => Date.parse(b.createdAt) - Date.parse(a.createdAt)
    );
    return NextResponse.json({ subscribers: subscribers.slice(0, 200) });
  }

  const subscribers = await prisma.subscriber.findMany({
    orderBy: { createdAt: 'desc' },
    take: 200,
  });
  return NextResponse.json({ subscribers });
}

export async function POST(req: Request) {
  try {
    const ip = getClientIp(req);
    const rl = checkRateLimit(`newsletter:${ip}`, 5, 60 * 60 * 1000);
    if (!rl.allowed) {
      return NextResponse.json(
        { error: 'Terlalu banyak permintaan langganan. Silakan coba lagi beberapa saat lagi.' },
        { status: 429 }
      );
    }

    const body = await req.json();
    const email = String(body.email || '').trim().toLowerCase().slice(0, 120);
    const name = String(body.name || '').trim().slice(0, 100);
    const message = String(body.message || '').trim().slice(0, 500);

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: 'Alamat email tidak valid' }, { status: 400 });
    }

    if (isLocalFallbackMode()) {
      const store = readLocalStore();
      const idx = store.subscribers.findIndex((s) => s.email === email);
      if (idx !== -1) {
        const updated = {
          ...store.subscribers[idx],
          ...(name ? { name } : {}),
          ...(message ? { message } : {}),
        };
        store.subscribers[idx] = updated;
        writeLocalStore(store);
        return NextResponse.json({ ok: true, subscriber: updated }, { status: 201 });
      }
      const created = {
        id: store.nextIds.subscriber++,
        email,
        name,
        message,
        createdAt: new Date().toISOString(),
      };
      store.subscribers.unshift(created);
      writeLocalStore(store);
      return NextResponse.json({ ok: true, subscriber: created }, { status: 201 });
    }

    const sub = await prisma.subscriber.upsert({
      where: { email },
      update: {
        ...(name ? { name } : {}),
        ...(message ? { message } : {}),
      },
      create: { email, name, message },
    });

    return NextResponse.json({ ok: true, subscriber: sub }, { status: 201 });
  } catch (err) {
    console.error('Newsletter error:', err);
    return NextResponse.json({ error: 'Gagal menyimpan langganan' }, { status: 500 });
  }
}
