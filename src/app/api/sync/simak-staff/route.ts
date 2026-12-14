import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';
import { canManageGlobalAdmin } from '@/lib/roles';
import { isLocalFallbackMode, readLocalStore, writeLocalStore } from '@/lib/localStore';
import { buildSimakApiUrl } from '@/lib/simak';
import { ensureLegacyStaffSeeded, findBestUnlinkedMatch, normalizeStaffName, parseBirthYear, type StaffCategory } from '@/lib/staff';
import { parsePositionOrder, parseRankGradeOrder, parseTmtDate, resolvePositionOrderValue } from '@/lib/duk';
import { parseOrgStructure } from '@/lib/orgStructure';

interface SimakStaffItem {
  external_id: string;
  name: string;
  category: StaffCategory;
  subject?: string | null;
  position?: string | null;
  nip_birth_year?: number | null;
  photo_key?: string | null;
  photo_url?: string | null;
  /** Pangkat / golongan ruang, mis. "Pembina (IV/a)". */
  rank_grade?: string | null;
  /** Status kepegawaian: PNS / PPPK / Guru Tetap / Honorer / dst. */
  employment_status?: string | null;
  /** TMT mulai bertugas (YYYY-MM-DD). */
  tmt_date?: string | null;
}

interface SimakStaffPayload {
  staff: SimakStaffItem[];
  synced_at?: string;
}

const MAX_ATTEMPTS = 3;
const TIMEOUT_MS = 15_000;

/**
 * Bangun peta nama ternormalisasi → jabatan struktural (Kepala Sekolah, Wakasek,
 * Kepala TU, Koordinator BK, dll.) dari pengaturan Struktur Organisasi web.
 */
function buildOrgPositionMap(
  orgStructureJson?: string | null
): Map<string, { position: string; positionOrder: number }> {
  const map = new Map<string, { position: string; positionOrder: number }>();
  const org = parseOrgStructure(orgStructureJson);
  const members = [org.principal, ...org.vicePrincipals, ...org.supportUnits];

  for (const member of members) {
    const name = String(member?.name || '').trim();
    const roleTitle = String(member?.roleTitle || '').trim();
    if (!name || !roleTitle) continue;
    const order = parsePositionOrder(roleTitle);
    // Hanya jabatan struktural (prioritas 1..4) yang disinkronkan dari bagan organisasi
    if (order < 1 || order > 4) continue;
    const key = normalizeStaffName(name);
    if (!key) continue;
    const existing = map.get(key);
    if (!existing || order < existing.positionOrder) {
      map.set(key, { position: roleTitle, positionOrder: order });
    }
  }
  return map;
}

/**
 * Pilih jabatan dengan prioritas struktural tertinggi (angka kecil = lebih tinggi).
 * Urutan evaluasi: Struktur Organisasi → SIMAK → Jabatan tersimpan di web
 * (jabatan tersimpan hanya menang bila prioritas strukturalnya lebih tinggi,
 *  sehingga jabatan manual seperti Wakasek / Ka. Lab tidak pernah tertimpa "Guru Mapel").
 */
function resolveMergedPosition(params: {
  orgMatch?: { position: string; positionOrder: number } | null;
  simakPosition: string;
  existingPosition?: string | null;
  existingPositionOrder?: number | null;
  category: StaffCategory;
}): { position: string; positionOrder: number } {
  const { orgMatch, simakPosition, existingPosition, existingPositionOrder, category } = params;
  const simakOrder = parsePositionOrder(simakPosition, category);

  let bestPosition = simakPosition;
  let bestOrder = simakOrder;

  if (orgMatch && orgMatch.positionOrder < bestOrder) {
    bestPosition = orgMatch.position;
    bestOrder = orgMatch.positionOrder;
  }

  const existingText = String(existingPosition || '').trim();
  if (existingText) {
    const existingOrder = resolvePositionOrderValue(existingText, existingPositionOrder, category);
    if (existingOrder < bestOrder) {
      bestPosition = existingText;
      bestOrder = existingOrder;
    } else if (!bestPosition) {
      bestPosition = existingText;
      bestOrder = existingOrder;
    }
  }

  return { position: bestPosition, positionOrder: bestOrder };
}

function isValidStaffPayload(value: unknown): value is SimakStaffPayload {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const obj = value as Record<string, unknown>;
  if (!Array.isArray(obj.staff)) return false;
  return obj.staff.every((item) => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) return false;
    const row = item as Record<string, unknown>;
    return (
      typeof row.external_id === 'string' &&
      row.external_id.trim().length > 0 &&
      typeof row.name === 'string' &&
      row.name.trim().length > 0 &&
      (row.category === 'guru' || row.category === 'pegawai')
    );
  });
}

async function fetchSimakStaff(baseUrl: string, apiKey: string): Promise<Response> {
  const url = buildSimakApiUrl('/v1/integration/web-dosman/staff', baseUrl);
  let lastError: unknown;

  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    try {
      const response = await fetch(url, {
        headers: { 'X-Integration-Key': apiKey },
        cache: 'no-store',
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      if ((response.status === 429 || response.status >= 500) && attempt < MAX_ATTEMPTS - 1) {
        await new Promise((r) => setTimeout(r, 300 * 2 ** attempt));
        continue;
      }
      return response;
    } catch (err) {
      lastError = err;
      if (attempt < MAX_ATTEMPTS - 1) {
        await new Promise((r) => setTimeout(r, 300 * 2 ** attempt));
      }
    }
  }

  throw new Error(lastError instanceof Error ? lastError.message : 'SIMAK tidak merespons');
}

export async function POST() {
  const admin = await requireAdmin();
  if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  if (!canManageGlobalAdmin(admin.role)) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  const baseUrl = String(process.env.SIMAK_API_BASE_URL || '').trim();
  const apiKey = String(process.env.SIMAK_API_KEY || '').trim();
  if (!baseUrl || !apiKey) {
    return NextResponse.json(
      { error: 'Konfigurasi SIMAK_API_BASE_URL atau SIMAK_API_KEY belum tersedia di server.' },
      { status: 503 }
    );
  }

  await ensureLegacyStaffSeeded();

  try {
    const response = await fetchSimakStaff(baseUrl, apiKey);
    if (!response.ok) {
      return NextResponse.json(
        { error: `Permintaan data guru/pegawai ke SIMAK ditolak (HTTP ${response.status}). Pastikan endpoint /v1/integration/web-dosman/staff sudah aktif di SIMAK.` },
        { status: 502 }
      );
    }

    let body: unknown;
    try {
      body = await response.json();
    } catch {
      return NextResponse.json({ error: 'Respons SIMAK bukan JSON yang valid' }, { status: 502 });
    }

    if (!isValidStaffPayload(body)) {
      return NextResponse.json({ error: 'Struktur respons data guru/pegawai dari SIMAK tidak valid' }, { status: 502 });
    }

    const simakList = body.staff;
    if (simakList.length === 0) {
      return NextResponse.json(
        { error: 'SIMAK mengembalikan 0 data guru/pegawai. Sinkronisasi dibatalkan demi keamanan agar data lama tidak otomatis dipensiunkan.' },
        { status: 422 }
      );
    }

    const syncedAt = new Date();
    const seenSimakIds = new Set<string>();
    let created = 0;
    let updated = 0;
    let retired = 0;
    let reactivated = 0;
    let photosUpdated = 0;

    if (isLocalFallbackMode()) {
      const store = readLocalStore();
      const list = [...(store.staffProfiles || [])];
      const orgPosMap = buildOrgPositionMap(store.settings?.orgStructureJson);
      const nowIso = syncedAt.toISOString();

      for (const item of simakList) {
        const extId = item.external_id.trim();
        seenSimakIds.add(extId);
        const subjectText = String(item.subject || item.position || '').trim();
        const birthYear = parseBirthYear(item.nip_birth_year);

        // --- Data DUK dari SIMAK ---
        const rankGrade = String(item.rank_grade || '').trim();
        const rankGradeOrder = parseRankGradeOrder(rankGrade);
        const employmentStatus = String(item.employment_status || '').trim();
        const tmtDate = parseTmtDate(item.tmt_date);
        const positionText = String(item.position || '').trim();
        const orgMatch = orgPosMap.get(normalizeStaffName(item.name)) || null;

        let target = list.find((s) => s.simakUserId === extId) || null;
        if (!target) {
          target = findBestUnlinkedMatch(list, item.name, item.category);
        }

        const mergedPos = resolveMergedPosition({
          orgMatch,
          simakPosition: positionText,
          existingPosition: target?.position,
          existingPositionOrder: target?.positionOrder,
          category: item.category,
        });

        // Foto dikelola manual dari web — sinkron SIMAK tidak pernah menimpa foto
        if (target) {
          if (target.status === 'pensiun') reactivated++;
          target.name = item.name.trim();
          target.category = item.category;
          target.subject = subjectText || target.subject;
          target.birthYear = birthYear;
          target.rankGrade = rankGrade || target.rankGrade || '';
          target.rankGradeOrder = rankGradeOrder || target.rankGradeOrder || 0;
          target.employmentStatus = employmentStatus || target.employmentStatus || '';
          target.tmtDate = tmtDate ? tmtDate.toISOString() : target.tmtDate ?? null;
          target.position = mergedPos.position;
          target.positionOrder = mergedPos.positionOrder;
          target.status = 'aktif';
          target.retiredAt = null;
          target.source = 'simak';
          target.simakUserId = extId;
          target.lastSyncedAt = nowIso;
          target.updatedAt = nowIso;
          updated++;
        } else {
          const nextId = store.nextIds.staff ?? Math.max(1, ...list.map((s) => s.id + 1));
          store.nextIds.staff = nextId + 1;
          list.push({
            id: nextId,
            name: item.name.trim(),
            category: item.category,
            subject: subjectText,
            servicePeriod: '',
            photoUrl: '',
            status: 'aktif',
            source: 'simak',
            simakUserId: extId,
            simakPhotoKey: '',
            birthYear,
            sortOrder: list.length + 1,
            rankGrade,
            rankGradeOrder,
            employmentStatus,
            tmtDate: tmtDate ? tmtDate.toISOString() : null,
            position: mergedPos.position,
            positionOrder: mergedPos.positionOrder,
            retiredAt: null,
            lastSyncedAt: nowIso,
            createdAt: nowIso,
            updatedAt: nowIso,
          });
          created++;
        }
      }

      // Guru/pegawai dari SIMAK yang sudah tidak ada di SIMAK -> pindahkan ke daftar pensiun (kecuali sudah ditandai mutasi)
      for (const s of list) {
        if (s.source === 'simak' && s.simakUserId && !seenSimakIds.has(s.simakUserId)) {
          if (s.status === 'aktif') {
            s.status = 'pensiun';
            s.retiredAt = nowIso;
            s.updatedAt = nowIso;
            retired++;
          }
        }
      }

      store.staffProfiles = list;
      writeLocalStore(store);

      return NextResponse.json({
        created,
        updated,
        retired,
        reactivated,
        photosUpdated,
        totalSimak: simakList.length,
        syncedAt: body.synced_at || nowIso,
      });
    }

    // Production MySQL mode
    const [existingAll, orgSetting] = await Promise.all([
      prisma.staffProfile.findMany(),
      prisma.siteSetting.findUnique({ where: { key: 'orgStructureJson' } }),
    ]);
    const orgPosMap = buildOrgPositionMap(orgSetting?.value);
    const bySimakId = new Map<string, (typeof existingAll)[number]>();
    for (const row of existingAll) {
      if (row.simakUserId) bySimakId.set(row.simakUserId, row);
    }
    const unlinkedPool = existingAll.filter((r) => !r.simakUserId);

    for (const item of simakList) {
      const extId = item.external_id.trim();
      seenSimakIds.add(extId);
      const subjectText = String(item.subject || item.position || '').trim();
      const birthYear = parseBirthYear(item.nip_birth_year);

      // --- Data DUK dari SIMAK ---
      const rankGrade = String(item.rank_grade || '').trim();
      const rankGradeOrder = parseRankGradeOrder(rankGrade);
      const employmentStatus = String(item.employment_status || '').trim();
      const tmtDate = parseTmtDate(item.tmt_date);
      const positionText = String(item.position || '').trim();
      const orgMatch = orgPosMap.get(normalizeStaffName(item.name)) || null;

      let existing = bySimakId.get(extId) || null;
      if (!existing) {
        const matched = findBestUnlinkedMatch(unlinkedPool, item.name, item.category);
        if (matched) {
          existing = matched;
          const idx = unlinkedPool.findIndex((u) => u.id === matched.id);
          if (idx >= 0) unlinkedPool.splice(idx, 1);
        }
      }

      const mergedPos = resolveMergedPosition({
        orgMatch,
        simakPosition: positionText,
        existingPosition: existing?.position,
        existingPositionOrder: existing?.positionOrder,
        category: item.category,
      });

      // Foto dikelola manual dari web — sinkron SIMAK tidak pernah menimpa foto
      if (existing) {
        if (existing.status === 'pensiun') reactivated++;
        await prisma.staffProfile.update({
          where: { id: existing.id },
          data: {
            name: item.name.trim(),
            category: item.category,
            subject: subjectText || existing.subject,
            birthYear,
            rankGrade: rankGrade || existing.rankGrade,
            rankGradeOrder: rankGradeOrder || existing.rankGradeOrder,
            employmentStatus: employmentStatus || existing.employmentStatus,
            tmtDate: tmtDate || existing.tmtDate,
            position: mergedPos.position,
            positionOrder: mergedPos.positionOrder,
            status: 'aktif',
            retiredAt: null,
            source: 'simak',
            simakUserId: extId,
            lastSyncedAt: syncedAt,
          },
        });
        updated++;
      } else {
        await prisma.staffProfile.create({
          data: {
            name: item.name.trim(),
            category: item.category,
            subject: subjectText,
            servicePeriod: '',
            photoUrl: '',
            simakPhotoKey: '',
            birthYear,
            rankGrade,
            rankGradeOrder,
            employmentStatus,
            tmtDate,
            position: mergedPos.position,
            positionOrder: mergedPos.positionOrder,
            status: 'aktif',
            source: 'simak',
            simakUserId: extId,
            lastSyncedAt: syncedAt,
            sortOrder: 100,
          },
        });
        created++;
      }
    }

    // Pindahkan guru/pegawai asal SIMAK yang sudah tidak ada di SIMAK ke status 'pensiun' (biarkan jika sudah 'mutasi')
    for (const row of existingAll) {
      if (row.source === 'simak' && row.simakUserId && !seenSimakIds.has(row.simakUserId)) {
        if (row.status === 'aktif') {
          await prisma.staffProfile.update({
            where: { id: row.id },
            data: {
              status: 'pensiun',
              retiredAt: syncedAt,
            },
          });
          retired++;
        }
      }
    }

    return NextResponse.json({
      created,
      updated,
      retired,
      reactivated,
      photosUpdated,
      totalSimak: simakList.length,
      syncedAt: body.synced_at || syncedAt.toISOString(),
    });
  } catch (err) {
    console.error('POST /api/sync/simak-staff error:', err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Gagal menarik data guru & pegawai dari SIMAK.' },
      { status: 500 }
    );
  }
}
