import { NextResponse } from 'next/server';
import { destroyCurrentSession } from '@/lib/auth';

export async function POST(req: Request) {
  let allDevices = false;
  try {
    const body = (await req.json()) as { allDevices?: boolean } | null;
    allDevices = Boolean(body?.allDevices);
  } catch {
    // Body opsional — kosong berarti hanya keluar dari sesi saat ini
  }

  await destroyCurrentSession({ allDevices });
  return NextResponse.json({ ok: true });
}
