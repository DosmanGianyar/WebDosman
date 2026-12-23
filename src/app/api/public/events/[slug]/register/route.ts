import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { checkRateLimit, getClientIp } from '@/lib/tracerStudyServer';
import {
  generateRegistrationNo,
  isRegistrationCurrentlyOpen,
  isValidBirthDate,
  isValidNisn,
  normalizeBirthDate,
  normalizeNisn,
  parseFormSchema,
  validateCustomAnswers,
} from '@/lib/competitionEvents';
import {
  assertUploadedEventFileExists,
  createSignedEventToken,
} from '@/lib/eventSecurity';

export async function POST(
  req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const ip = getClientIp(req);
  const rl = checkRateLimit(`pub-evt-reg:${slug}:${ip}`, 15, 30 * 60 * 1000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: 'Terlalu banyak percobaan pendaftaran. Silakan tunggu beberapa menit.' },
      { status: 429 }
    );
  }

  const event = await prisma.competitionEvent.findUnique({
    where: { slug: String(slug || '').trim().toLowerCase() },
    include: {
      branches: { where: { isActive: true } },
    },
  });
  if (!event) {
    return NextResponse.json({ error: 'Kegiatan tidak ditemukan.' }, { status: 404 });
  }

  const openState = isRegistrationCurrentlyOpen(event);
  if (!openState.open) {
    return NextResponse.json({ error: openState.reason }, { status: 403 });
  }

  try {
    const body = await req.json();
    const branchId = Number(body.branchId);
    const branch = event.branches.find((b) => b.id === branchId);
    if (!branch) {
      return NextResponse.json(
        { error: 'Cabang lomba tidak valid atau sudah ditutup.' },
        { status: 400 }
      );
    }

    const nisn = normalizeNisn(body.nisn);
    if (!isValidNisn(nisn)) {
      return NextResponse.json(
        { error: 'NISN wajib terdiri dari tepat 10 digit angka.' },
        { status: 400 }
      );
    }

    const fullName = String(body.fullName || '').trim().slice(0, 191);
    const birthDate = normalizeBirthDate(body.birthDate);
    const schoolName = String(body.schoolName || '').trim().slice(0, 191);
    const gradeLevel = String(body.gradeLevel || '').trim().slice(0, 64);
    const phone = String(body.phone || '').trim().slice(0, 64);
    const email = String(body.email || '').trim().slice(0, 191);
    const teamName = String(body.teamName || '').trim().slice(0, 191);
    const photoUrl = String(body.photoUrl || '').trim().slice(0, 500);
    const paymentProofUrl = String(body.paymentProofUrl || '').trim().slice(0, 500);

    if (fullName.length < 2) {
      return NextResponse.json({ error: 'Nama lengkap peserta wajib diisi.' }, { status: 400 });
    }
    if (!isValidBirthDate(birthDate)) {
      return NextResponse.json(
        { error: 'Tanggal lahir peserta wajib diisi dengan tanggal yang valid.' },
        { status: 400 }
      );
    }
    if (schoolName.length < 2) {
      return NextResponse.json({ error: 'Asal sekolah wajib diisi.' }, { status: 400 });
    }
    if (phone.length < 8) {
      return NextResponse.json({ error: 'Nomor WhatsApp aktif wajib diisi.' }, { status: 400 });
    }

    if (event.requireParticipantPhoto && !photoUrl) {
      return NextResponse.json(
        { error: 'Pas foto peserta wajib diunggah.' },
        { status: 400 }
      );
    }
    if (photoUrl) {
      const okPhoto = await assertUploadedEventFileExists(photoUrl, event.slug, 'photo');
      if (!okPhoto) {
        return NextResponse.json({ error: 'File pas foto tidak valid atau belum terunggah.' }, { status: 400 });
      }
    }

    const isPaid = branch.feeAmount > 0;
    if (paymentProofUrl) {
      const okPay = await assertUploadedEventFileExists(paymentProofUrl, event.slug, 'payment');
      if (!okPay) {
        return NextResponse.json({ error: 'File bukti transfer tidak valid atau belum terunggah.' }, { status: 400 });
      }
    }

    // Validasi Tim/Beregu jika participantType === 'tim'
    const normalizedMembers: Array<{
      nisn: string;
      fullName: string;
      birthDate: string;
      gradeLevel: string;
      photoUrl: string;
      memberOrder: number;
    }> = [];

    if (branch.participantType === 'tim') {
      if (teamName.length < 2) {
        return NextResponse.json(
          { error: 'Nama Tim wajib diisi untuk cabang lomba beregu/tim.' },
          { status: 400 }
        );
      }
      const rawMembers = Array.isArray(body.members) ? body.members : [];
      const totalSize = 1 + rawMembers.length;
      if (totalSize < branch.teamMinSize || totalSize > branch.teamMaxSize) {
        return NextResponse.json(
          {
            error: `Jumlah total anggota tim (termasuk ketua) harus antara ${branch.teamMinSize} hingga ${branch.teamMaxSize} orang.`,
          },
          { status: 400 }
        );
      }

      const seenTeamNisns = new Set<string>([nisn]);
      for (let i = 0; i < rawMembers.length; i++) {
        const m = rawMembers[i] || {};
        const mNisn = normalizeNisn(m.nisn);
        const mName = String(m.fullName || '').trim().slice(0, 191);
        const mBirthDate = normalizeBirthDate(m.birthDate);
        const mGrade = String(m.gradeLevel || '').trim().slice(0, 64);
        const mPhoto = String(m.photoUrl || '').trim().slice(0, 500);
        if (!isValidNisn(mNisn)) {
          return NextResponse.json(
            { error: `NISN Anggota #${i + 2} wajib tepat 10 digit angka.` },
            { status: 400 }
          );
        }
        if (seenTeamNisns.has(mNisn)) {
          return NextResponse.json(
            { error: `NISN ${mNisn} tidak boleh duplikat di dalam satu tim.` },
            { status: 400 }
          );
        }
        seenTeamNisns.add(mNisn);
        if (mName.length < 2) {
          return NextResponse.json(
            { error: `Nama lengkap Anggota #${i + 2} wajib diisi.` },
            { status: 400 }
          );
        }
        if (!isValidBirthDate(mBirthDate)) {
          return NextResponse.json(
            { error: `Tanggal lahir Anggota #${i + 2} wajib diisi dengan tanggal yang valid.` },
            { status: 400 }
          );
        }
        if (mPhoto && !mPhoto.startsWith(`/uploads/events/${event.slug}/`)) {
          return NextResponse.json({ error: 'URL foto anggota tidak valid.' }, { status: 400 });
        }
        normalizedMembers.push({
          nisn: mNisn,
          fullName: mName,
          birthDate: mBirthDate,
          gradeLevel: mGrade,
          photoUrl: mPhoto,
          memberOrder: i + 2,
        });
      }
    }

    // Validasi jawaban form dinamis (Google Form style)
    const schema = parseFormSchema(event.formSchemaJson);
    const answerCheck = validateCustomAnswers(schema, body.answers);
    if (!answerCheck.ok) {
      return NextResponse.json({ error: answerCheck.error }, { status: 400 });
    }

    // Cek kuota cabang
    const branchRegCount = await prisma.competitionRegistration.count({
      where: { eventId: event.id, branchId: branch.id, status: { not: 'rejected' } },
    });
    if (branch.quota && branchRegCount >= branch.quota) {
      return NextResponse.json(
        { error: `Kuota peserta cabang "${branch.name}" sudah penuh (${branch.quota}).` },
        { status: 409 }
      );
    }

    // Cek keunikan NISN lintas pendaftar utama & anggota tim sesuai aturan allowMultiBranchPerNisn
    const allNisns = [nisn, ...normalizedMembers.map((m) => m.nisn)];
    const dupFilter = event.allowMultiBranchPerNisn
      ? { eventId: event.id, branchId: branch.id, nisn: { in: allNisns } }
      : { eventId: event.id, nisn: { in: allNisns } };

    const [dupLead, dupMember] = await Promise.all([
      prisma.competitionRegistration.findFirst({
        where: dupFilter,
        include: { branch: { select: { name: true } } },
      }),
      prisma.competitionTeamMember.findFirst({
        where: dupFilter,
        include: { branch: { select: { name: true } } },
      }),
    ]);

    if (dupLead || dupMember) {
      const hitNisn = dupLead?.nisn || dupMember?.nisn;
      const hitBranch = dupLead?.branch.name || dupMember?.branch.name;
      return NextResponse.json(
        {
          error: event.allowMultiBranchPerNisn
            ? `NISN ${hitNisn} sudah terdaftar pada cabang "${hitBranch}". Gunakan tab Cek Status untuk melihat bukti pendaftaran.`
            : `NISN ${hitNisn} sudah terdaftar di kegiatan ini (cabang "${hitBranch}"). Aturan kegiatan ini membatasi 1 NISN untuk 1 cabang lomba.`,
        },
        { status: 409 }
      );
    }

    const totalEventRegs = await prisma.competitionRegistration.count({
      where: { eventId: event.id },
    });
    const registrationNo = generateRegistrationNo(event.slug, branch.code, totalEventRegs + 1);

    const created = await prisma.competitionRegistration.create({
      data: {
        eventId: event.id,
        branchId: branch.id,
        nisn,
        registrationNo,
        teamName: branch.participantType === 'tim' ? teamName : '',
        fullName,
        birthDate,
        schoolName,
        gradeLevel,
        phone,
        email,
        photoUrl,
        paymentProofUrl: isPaid ? paymentProofUrl : '',
        paymentStatus: isPaid ? (paymentProofUrl ? 'pending' : 'unpaid') : 'free',
        answersJson: JSON.stringify(answerCheck.answers),
        status: 'pending',
        awardLabel: 'Peserta',
        members: normalizedMembers.length
          ? {
              create: normalizedMembers.map((m) => ({
                eventId: event.id,
                branchId: branch.id,
                nisn: m.nisn,
                fullName: m.fullName,
                birthDate: m.birthDate,
                gradeLevel: m.gradeLevel,
                photoUrl: m.photoUrl,
                memberOrder: m.memberOrder,
              })),
            }
          : undefined,
      },
      include: {
        branch: { select: { code: true, name: true, level: true, participantType: true, feeAmount: true } },
        members: { orderBy: { memberOrder: 'asc' } },
      },
    });

    const canDownloadProof = !isPaid || Boolean(created.paymentProofUrl);
    const proofToken = canDownloadProof
      ? createSignedEventToken({
          action: 'proof',
          slug: event.slug,
          nisn: created.nisn,
          regNo: created.registrationNo,
          regId: created.id,
        })
      : null;
    const paymentToken =
      isPaid && !created.paymentProofUrl
        ? createSignedEventToken({
            action: 'payment_upload',
            slug: event.slug,
            nisn: created.nisn,
            regNo: created.registrationNo,
            regId: created.id,
          })
        : null;

    return NextResponse.json(
      {
        registration: {
          id: created.id,
          registrationNo: created.registrationNo,
          nisn: created.nisn,
          fullName: created.fullName,
          teamName: created.teamName,
          schoolName: created.schoolName,
          branchName: created.branch.name,
          feeAmount: created.branch.feeAmount,
          status: created.status,
          paymentStatus: created.paymentStatus,
          hasPaymentProof: Boolean(created.paymentProofUrl),
          canDownloadProof,
          paymentToken,
          proofDownloadUrl: proofToken
            ? `/api/public/events/${encodeURIComponent(event.slug)}/proof?t=${encodeURIComponent(proofToken)}`
            : null,
        },
      },
      { status: 201 }
    );
  } catch (err) {
    console.error('Public event registration error:', err);
    return NextResponse.json({ error: 'Gagal mengirim pendaftaran. Coba lagi.' }, { status: 500 });
  }
}
