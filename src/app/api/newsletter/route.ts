import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';

export async function GET() {
  const admin = await requireAdmin();
  if (!admin) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const subscribers = await prisma.subscriber.findMany({
    orderBy: { createdAt: 'desc' },
    take: 200,
  });
  return NextResponse.json({ subscribers });
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const email = String(body.email || '').trim().toLowerCase();
    const name = String(body.name || '').trim();
    const message = String(body.message || '').trim();

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: 'Alamat email tidak valid' }, { status: 400 });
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
