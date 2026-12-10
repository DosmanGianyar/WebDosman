import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';
import { canManageGlobalAdmin } from '@/lib/roles';
import { isLocalFallbackMode, readLocalStore, writeLocalStore } from '@/lib/localStore';
import { getSiteSettings } from '@/lib/data';
import { buildSimakApiUrl } from '@/lib/simak';
import {
  parseStudentOrg,
  type ExecutiveTier,
  type StudentOrgData,
  type StudentOrgDivision,
  type StudentOrgMember,
  type StudentOrgType,
} from '@/lib/studentOrg';

interface SimakAdvisor {
  external_id: string;
  name: string;
  position?: string;
  division?: string;
  period?: string;
}

interface SimakOrgMember {
  external_id: string;
  name: string;
  class_name?: string;
  role?: string;
  position?: string;
  division?: string;
  period?: string;
}

interface SimakStudentOrgPayload {
  found?: boolean;
  org_type?: string;
  name?: string;
  description?: string;
  period?: string;
  logo_url?: string | null;
  advisors?: SimakAdvisor[];
  members?: SimakOrgMember[];
}

function normKey(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9]/g, '');
}

function classifyExecutiveTier(member: SimakOrgMember): ExecutiveTier | null {
  const role = String(member.role || '').toLowerCase();
  const pos = String(member.position || '').trim();
  const div = String(member.division || '').trim();
  const isDivisionRole = /sekbid|seksi|bidang|komisi/i.test(pos);
  const isBphDivision = !div || /inti|bph|harian|pengurus\s*inti/i.test(div);

  if (!isDivisionRole && (role === 'ketua' || /\bketua\s*umum\b|^ketua(\s+osis|\s+mpk)?$/i.test(pos))) {
    if (!/wakil/i.test(pos)) return 'ketua';
  }
  if (!isDivisionRole && (role === 'wakil_ketua' || /wakil\s*ketua/i.test(pos))) {
    return 'wakil';
  }
  if (isBphDivision && !isDivisionRole && /sekretaris|bendahara/i.test(pos)) {
    return 'sekretaris_bendahara';
  }
  return null;
}

export async function POST(req: Request) {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!canManageGlobalAdmin(admin.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const baseUrl = String(process.env.SIMAK_API_BASE_URL || '').trim();
  const apiKey = String(process.env.SIMAK_API_KEY || '').trim();
  if (!baseUrl || !apiKey) {
    return NextResponse.json(
      { error: 'Konfigurasi SIMAK_API_BASE_URL atau SIMAK_API_KEY belum tersedia.' },
      { status: 503 }
    );
  }

  let orgType: StudentOrgType = 'osis';
  try {
    const body = await req.json();
    if (body?.orgType === 'mpk') orgType = 'mpk';
  } catch {
    // default osis
  }

  const settingKey = orgType === 'mpk' ? 'mpkStructureJson' : 'osisStructureJson';

  try {
    const url = buildSimakApiUrl(`/v1/integration/web-dosman/student-org/${orgType}`, baseUrl);
    const res = await fetch(url, {
      headers: { 'X-Integration-Key': apiKey },
      cache: 'no-store',
      signal: AbortSignal.timeout(15_000),
    });

    if (!res.ok) {
      return NextResponse.json(
        { error: `Permintaan data ${orgType.toUpperCase()} ke SIMAK ditolak (HTTP ${res.status}).` },
        { status: 502 }
      );
    }

    const payload = (await res.json()) as SimakStudentOrgPayload;
    if (!payload.found) {
      return NextResponse.json(
        { error: `Unit ${orgType.toUpperCase()} belum ditemukan di SIMAK.` },
        { status: 404 }
      );
    }

    const settings = await getSiteSettings();
    const existing = parseStudentOrg(settings[settingKey], orgType);

    // Kumpulkan foto yang sudah pernah diupload manual agar tidak hilang saat sinkron
    const photoByName = new Map<string, string>();
    for (const m of [...existing.advisors, ...existing.executives]) {
      if (m.name && m.photoUrl) photoByName.set(normKey(m.name), m.photoUrl);
    }
    for (const d of existing.divisions) {
      if (d.coordinatorName && d.coordinatorPhoto) {
        photoByName.set(normKey(d.coordinatorName), d.coordinatorPhoto);
      }
    }

    const simakAdvisors = Array.isArray(payload.advisors) ? payload.advisors : [];
    const advisors: StudentOrgMember[] = [];

    // Pertahankan Penanggung Jawab (Kepala Sekolah) bila tidak ada di daftar pembina SIMAK
    const existingKepsek = existing.advisors.find((a) => /kepala\s*sekolah|penanggung\s*jawab/i.test(a.roleTitle));
    if (
      existingKepsek &&
      !simakAdvisors.some((a) => normKey(a.name) === normKey(existingKepsek.name))
    ) {
      advisors.push(existingKepsek);
    }

    for (const adv of simakAdvisors) {
      if (!adv.name?.trim()) continue;
      advisors.push({
        id: `${orgType}-adv-${adv.external_id}`,
        roleTitle: adv.position?.trim() || `Pembina ${orgType.toUpperCase()}`,
        name: adv.name.trim(),
        className: adv.division?.trim() || 'Pembina',
        photoUrl: photoByName.get(normKey(adv.name)) || '',
      });
    }

    const simakMembers = Array.isArray(payload.members) ? payload.members : [];
    const executives: StudentOrgMember[] = [];
    const divisionBuckets = new Map<string, SimakOrgMember[]>();

    for (const member of simakMembers) {
      if (!member.name?.trim()) continue;
      const tier = classifyExecutiveTier(member);
      if (tier) {
        executives.push({
          id: `${orgType}-exec-${member.external_id}`,
          roleTitle:
            member.position?.trim() ||
            (tier === 'ketua'
              ? `Ketua Umum ${orgType.toUpperCase()}`
              : tier === 'wakil'
                ? 'Wakil Ketua'
                : 'Pengurus Inti'),
          name: member.name.trim(),
          className: member.class_name?.trim() || '',
          photoUrl: photoByName.get(normKey(member.name)) || '',
          tier,
        });
      } else {
        const divName =
          member.division?.trim() ||
          (orgType === 'mpk' ? 'Anggota Komisi MPK' : 'Seksi Bidang / Anggota');
        const list = divisionBuckets.get(divName) || [];
        list.push(member);
        divisionBuckets.set(divName, list);
      }
    }

    const tierRank: Record<ExecutiveTier, number> = {
      ketua: 1,
      wakil: 2,
      sekretaris_bendahara: 3,
    };
    executives.sort(
      (a, b) =>
        (tierRank[a.tier || 'sekretaris_bendahara'] - tierRank[b.tier || 'sekretaris_bendahara']) ||
        a.roleTitle.localeCompare(b.roleTitle, 'id')
    );

    const divisions: StudentOrgDivision[] = [];
    for (const [divName, members] of Array.from(divisionBuckets.entries()).sort((a, b) =>
      a[0].localeCompare(b[0], 'id')
    )) {
      const coordIdx = members.findIndex((m) =>
        /koordinator|ketua/i.test(String(m.position || ''))
      );
      const coord = coordIdx >= 0 ? members[coordIdx] : members[0];
      const others = members.filter((_, i) => i !== (coordIdx >= 0 ? coordIdx : 0));

      divisions.push({
        id: `${orgType}-div-${normKey(divName) || divisions.length + 1}`,
        name: divName,
        focus: '',
        coordinatorName: coord?.name?.trim() || '',
        coordinatorRole:
          coord?.position?.trim() || (orgType === 'mpk' ? 'Ketua Komisi' : 'Koordinator'),
        coordinatorClass: coord?.class_name?.trim() || '',
        coordinatorPhoto: coord?.name ? photoByName.get(normKey(coord.name)) || '' : '',
        members: others.map((m) => ({
          id: `${orgType}-m-${m.external_id}`,
          roleTitle: m.position?.trim() || 'Anggota',
          name: m.name.trim(),
          className: m.class_name?.trim() || '',
        })),
      });
    }

    const rawPeriod = String(payload.period || '').trim();
    const formattedPeriod = rawPeriod
      ? /^masa\s+bakti/i.test(rawPeriod)
        ? rawPeriod
        : `Masa Bakti ${rawPeriod}`
      : existing.period;

    const nextData: StudentOrgData = {
      ...existing,
      period: formattedPeriod,
      description: String(payload.description || '').trim() || existing.description,
      advisors: advisors.length > 0 ? advisors : existing.advisors,
      executives: executives.length > 0 ? executives : existing.executives,
      divisions: divisions.length > 0 ? divisions : existing.divisions,
    };

    const serialized = JSON.stringify(nextData);

    if (isLocalFallbackMode()) {
      const store = readLocalStore();
      store.settings[settingKey] = serialized;
      writeLocalStore(store);
    } else {
      await prisma.siteSetting.upsert({
        where: { key: settingKey },
        update: { value: serialized },
        create: { key: settingKey, value: serialized },
      });
    }

    return NextResponse.json({
      data: nextData,
      serialized,
      stats: {
        advisors: simakAdvisors.length,
        executives: executives.length,
        divisions: divisions.length,
        totalMembers: simakMembers.length,
      },
    });
  } catch (err) {
    console.error(`POST /api/sync/simak-student-org (${orgType}) error:`, err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Gagal menarik data dari SIMAK.' },
      { status: 500 }
    );
  }
}
