import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';
import { canManageGlobalAdmin } from '@/lib/roles';
import { isLocalFallbackMode, readLocalStore, writeLocalStore } from '@/lib/localStore';
import { getSiteSettings } from '@/lib/data';
import { buildSimakApiUrl } from '@/lib/simak';
import { normalizeStaffName } from '@/lib/staff';
import {
  isManualWebPhoto,
  resolveStudentPhotoWithManualPriority,
} from '@/lib/simakStudentPhotos';
import {
  createStudentOrgArchiveEntry,
  hasFilledStudentOrgMembers,
  parseStudentOrg,
  upsertStudentOrgArchive,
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
  photo_key?: string | null;
  photo_url?: string | null;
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
  return normalizeStaffName(name).replace(/\s+/g, '');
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

function bphSortRank(roleTitle: string): number {
  const lower = roleTitle.toLowerCase();
  const isWakilOr2 = /wakil|2\b|ii\b/.test(lower);
  if (lower.includes('sekretaris')) return isWakilOr2 ? 2 : 1;
  if (lower.includes('bendahara')) return isWakilOr2 ? 4 : 3;
  return 5;
}

function advisorSortRank(roleTitle: string): number {
  const lower = roleTitle.toLowerCase();
  if (/penanggung\s*jawab|kepala\s*sekolah|^pembina(\s+osis|\s+mpk)?$/.test(lower)) return 1;
  if (/wakil\s*pembina/.test(lower)) return 2;
  if (/pengarah/.test(lower)) return 3;
  if (/sekretaris/.test(lower)) return 4;
  if (/bendahara/.test(lower)) return 5;
  return 6;
}

function divisionMemberRank(position: string): number {
  const lower = position.toLowerCase();
  const isWakil = /wakil/.test(lower);
  if (!isWakil && /(^|\s)(ketua|koordinator)\b/.test(lower)) return 1;
  if (isWakil && /ketua|koordinator/.test(lower)) return 2;
  if (/sekretaris/.test(lower)) return 3;
  if (/bendahara/.test(lower)) return 4;
  return 5;
}

function extractDivisionMatchKey(raw: string): string {
  // Normalisasi "Sekbid 4 (Sub. Akademik) — ..." dan "Sekbid 4 (Sub Akademik) — ..." agar cocok
  const head = raw.split(/\s*[—–]\s*/)[0] || raw;
  return head.toLowerCase().replace(/[^a-z0-9]/g, '');
}

function splitDivisionNameAndFocus(raw: string): { name: string; focus: string } {
  const parts = raw.split(/\s*[—–]\s*/);
  if (parts.length >= 2) {
    return {
      name: parts[0].trim(),
      focus: parts.slice(1).join(' — ').trim(),
    };
  }
  return { name: raw.trim(), focus: '' };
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

    // Kumpulkan foto yang sudah ada di Web (prioritaskan foto manual yang diunggah lewat Web)
    const photoByName = new Map<string, string>();
    const rememberPhoto = (name?: string | null, url?: string | null) => {
      const key = name ? normKey(name) : '';
      const cleanUrl = String(url || '').trim();
      if (!key || !cleanUrl) return;
      const prev = photoByName.get(key);
      if (!prev || (isManualWebPhoto(cleanUrl) && !isManualWebPhoto(prev))) {
        photoByName.set(key, cleanUrl);
      }
    };
    for (const m of [...existing.advisors, ...existing.executives, ...(existing.rosterMembers || [])]) {
      rememberPhoto(m.name, m.photoUrl);
    }
    for (const d of existing.divisions) {
      rememberPhoto(d.coordinatorName, d.coordinatorPhoto);
      for (const dm of d.members || []) {
        rememberPhoto(dm.name, dm.photoUrl);
      }
    }
    const photoDownloadCache = new Map<string, string | null>();

    const simakAdvisors = Array.isArray(payload.advisors) ? payload.advisors : [];
    const topAdvisors: StudentOrgMember[] = [];
    const divisionAdvisorMap = new Map<string, string[]>();
    const seenAdvisorKeys = new Set<string>();

    for (const adv of simakAdvisors) {
      const name = String(adv.name || '').trim();
      if (!name) continue;
      const pos = String(adv.position || '').trim() || `Pembina ${orgType.toUpperCase()}`;
      const div = String(adv.division || '').trim();

      // Jika pembina khusus Sekbid / Komisi, tempelkan langsung ke kartu Sekbid/Komisi terkait
      if (/sekbid|seksi\s*bidang|komisi/i.test(div) || /pembina\s+(sekbid|seksi|komisi)/i.test(pos)) {
        const key = extractDivisionMatchKey(div || pos.replace(/^pembina\s+/i, ''));
        if (key) {
          const arr = divisionAdvisorMap.get(key) || [];
          if (!arr.includes(name)) arr.push(name);
          divisionAdvisorMap.set(key, arr);
        }
        continue;
      }

      const dedupKey = normKey(name);
      if (seenAdvisorKeys.has(dedupKey)) continue;
      seenAdvisorKeys.add(dedupKey);

      topAdvisors.push({
        id: `${orgType}-adv-${adv.external_id}`,
        roleTitle: pos,
        name,
        className: div || 'Pembina',
        photoUrl: photoByName.get(dedupKey) || '',
      });
    }

    topAdvisors.sort(
      (a, b) =>
        advisorSortRank(a.roleTitle) - advisorSortRank(b.roleTitle) ||
        a.roleTitle.localeCompare(b.roleTitle, 'id', { numeric: true })
    );

    const simakMembers = Array.isArray(payload.members) ? payload.members : [];
    const executives: StudentOrgMember[] = [];
    const divisionBuckets = new Map<string, SimakOrgMember[]>();

    for (const member of simakMembers) {
      if (!member.name?.trim()) continue;
      const tier = classifyExecutiveTier(member);
      if (tier) {
        const resolvedPhoto = await resolveStudentPhotoWithManualPriority({
          existingPhotoUrl: photoByName.get(normKey(member.name)) || '',
          simakPhoto: member.photo_url
            ? {
                external_id: member.external_id,
                name: member.name,
                photo_key: member.photo_key,
                photo_url: member.photo_url,
              }
            : null,
          memoryCache: photoDownloadCache,
        });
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
          photoUrl: resolvedPhoto,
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
    executives.sort((a, b) => {
      const tr =
        tierRank[a.tier || 'sekretaris_bendahara'] - tierRank[b.tier || 'sekretaris_bendahara'];
      if (tr !== 0) return tr;
      if (a.tier === 'sekretaris_bendahara') {
        const br = bphSortRank(a.roleTitle) - bphSortRank(b.roleTitle);
        if (br !== 0) return br;
      }
      return a.roleTitle.localeCompare(b.roleTitle, 'id', { numeric: true });
    });

    const divisions: StudentOrgDivision[] = [];
    const sortedEntries = Array.from(divisionBuckets.entries()).sort((a, b) =>
      a[0].localeCompare(b[0], 'id', { numeric: true, sensitivity: 'base' })
    );

    for (const [rawDivName, members] of sortedEntries) {
      const sortedMembers = [...members].sort(
        (a, b) =>
          divisionMemberRank(String(a.position || '')) -
            divisionMemberRank(String(b.position || '')) ||
          a.name.localeCompare(b.name, 'id')
      );

      const coord = sortedMembers[0];
      const others = sortedMembers.slice(1);
      const { name: cleanName, focus } = splitDivisionNameAndFocus(rawDivName);
      const matchKey = extractDivisionMatchKey(rawDivName);
      const matchedAdvisors = divisionAdvisorMap.get(matchKey) || [];

      const coordPhoto = coord?.name
        ? await resolveStudentPhotoWithManualPriority({
            existingPhotoUrl: photoByName.get(normKey(coord.name)) || '',
            simakPhoto: coord.photo_url
              ? {
                  external_id: coord.external_id,
                  name: coord.name,
                  photo_key: coord.photo_key,
                  photo_url: coord.photo_url,
                }
              : null,
            memoryCache: photoDownloadCache,
          })
        : '';

      const mappedMembers = [];
      for (const m of others) {
        const mPhoto = await resolveStudentPhotoWithManualPriority({
          existingPhotoUrl: photoByName.get(normKey(m.name)) || '',
          simakPhoto: m.photo_url
            ? {
                external_id: m.external_id,
                name: m.name,
                photo_key: m.photo_key,
                photo_url: m.photo_url,
              }
            : null,
          memoryCache: photoDownloadCache,
        });
        mappedMembers.push({
          id: `${orgType}-m-${m.external_id}`,
          roleTitle: m.position?.trim() || 'Anggota',
          name: m.name.trim(),
          className: m.class_name?.trim() || '',
          photoUrl: mPhoto,
        });
      }

      divisions.push({
        id: `${orgType}-div-${matchKey || divisions.length + 1}`,
        name: cleanName,
        focus,
        advisorName: matchedAdvisors.join(', '),
        coordinatorName: coord?.name?.trim() || '',
        coordinatorRole:
          coord?.position?.trim() || (orgType === 'mpk' ? 'Ketua Komisi' : 'Ketua Sekbid'),
        coordinatorClass: coord?.class_name?.trim() || '',
        coordinatorPhoto: coordPhoto,
        members: mappedMembers,
      });
    }

    const rawPeriod = String(payload.period || '').trim();
    const formattedPeriod = rawPeriod
      ? /^masa\s+bakti/i.test(rawPeriod)
        ? rawPeriod
        : `Masa Bakti ${rawPeriod}`
      : existing.period;

    let nextArchives = Array.isArray(existing.archives) ? [...existing.archives] : [];
    const existingPeriodKey = String(existing.period || '').trim().toLowerCase();
    const nextPeriodKey = formattedPeriod.trim().toLowerCase();
    if (
      existingPeriodKey &&
      existingPeriodKey !== nextPeriodKey &&
      hasFilledStudentOrgMembers(existing)
    ) {
      nextArchives = upsertStudentOrgArchive(
        nextArchives,
        createStudentOrgArchiveEntry(existing)
      );
    }
    nextArchives = nextArchives.filter(
      (a) => a.period.trim().toLowerCase() !== nextPeriodKey
    );

    const nextData: StudentOrgData = {
      ...existing,
      period: formattedPeriod,
      description: String(payload.description || '').trim() || existing.description,
      advisors: topAdvisors.length > 0 ? topAdvisors : existing.advisors,
      executives: executives.length > 0 ? executives : existing.executives,
      divisions: divisions.length > 0 ? divisions : existing.divisions,
      archives: nextArchives,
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
