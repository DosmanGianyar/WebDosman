import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { isLocalFallbackMode, readLocalStore } from '@/lib/localStore';
import { toAdminAlumniDTO } from '@/lib/tracerStudy';
import { checkRateLimit, getClientIp, hashEditToken } from '@/lib/tracerStudyServer';

export async function POST(req: Request) {
  const ip = getClientIp(req);
  const rl = checkRateLimit(`tracer-lookup:${ip}`, 15, 60 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'Terlalu banyak percobaan pencarian kode. Silakan coba lagi nanti.' },
      { status: 429 }
    );
  }

  try {
    const body = (await req.json().catch(() => ({}))) as { editToken?: unknown };
    const plainToken = String(body.editToken || '').trim();
    if (!plainToken || plainToken.length < 6) {
      return NextResponse.json(
        { error: 'Masukkan kode pembaruan alumni yang valid (mis. DOSMAN-XXXXXX).' },
        { status: 400 }
      );
    }

    const tokenHash = hashEditToken(plainToken);

    const record = isLocalFallbackMode()
      ? (readLocalStore().alumniTracers || []).find((item) => item.editTokenHash === tokenHash) || null
      : await prisma.alumniTracer.findFirst({ where: { editTokenHash: tokenHash } });

    if (!record) {
      return NextResponse.json(
        { error: 'Kode pembaruan tidak ditemukan. Periksa kembali kode Anda atau hubungi Admin/BK sekolah.' },
        { status: 404 }
      );
    }

    return NextResponse.json({ item: toAdminAlumniDTO(record) });
  } catch (err) {
    console.error('Lookup tracer token error:', err);
    return NextResponse.json({ error: 'Gagal memuat data alumni.' }, { status: 500 });
  }
}
