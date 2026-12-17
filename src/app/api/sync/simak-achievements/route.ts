import fs from 'fs/promises';
import path from 'path';
import crypto from 'crypto';
import sharp from 'sharp';
import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';
import { requireAdmin } from '@/lib/auth';
import { parseEventDateInput } from '@/lib/eventDate';
import { isLocalFallbackMode, readLocalStore, writeLocalStore } from '@/lib/localStore';
import { canManageGlobalAdmin } from '@/lib/roles';
import { buildSimakApiUrl } from '@/lib/simak';
import { DEFAULT_POST_COVER_IMAGE } from '@/lib/postDefaults';

interface SimakAchievementStudent {
  name: string;
  class_name?: string | null;
}

interface SimakAchievementItem {
  external_id: string;
  title: string;
  event_name?: string | null;
  organizer?: string | null;
  level?: string | null;
  level_label?: string | null;
  rank?: string | null;
  field_category?: string | null;
  field_category_label?: string | null;
  participation_type?: string | null;
  participation_type_label?: string | null;
  achievement_date?: string | null;
  extracurricular_name?: string | null;
  pembina_names?: string[];
  description?: string | null;
  students?: SimakAchievementStudent[];
  photo_key?: string | null;
  photo_url?: string | null;
  photos?: Array<{ key?: string | null; url?: string | null }>;
  photo_urls?: string[];
  is_curated?: boolean;
  curation_status?: string | null;
}

interface SimakAchievementsPayload {
  synced_at?: string;
  total?: number;
  achievements: SimakAchievementItem[];
}

const DEFAULT_COVER = DEFAULT_POST_COVER_IMAGE;
const MAX_ATTEMPTS = 3;
const TIMEOUT_MS = 20_000;

function isValidPayload(value: unknown): value is SimakAchievementsPayload {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const obj = value as Record<string, unknown>;
  if (!Array.isArray(obj.achievements)) return false;
  return obj.achievements.every((item) => {
    if (!item || typeof item !== 'object' || Array.isArray(item)) return false;
    const row = item as Record<string, unknown>;
    return (
      typeof row.external_id === 'string' &&
      row.external_id.trim().length > 0 &&
      typeof row.title === 'string' &&
      row.title.trim().length > 0
    );
  });
}

async function fetchSimakAchievements(baseUrl: string, apiKey: string): Promise<Response> {
  const url = buildSimakApiUrl('/v1/integration/web-dosman/achievements', baseUrl);
  let lastError: unknown;

  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    try {
      const res = await fetch(url, {
        headers: { 'X-Integration-Key': apiKey },
        cache: 'no-store',
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      if ((res.status === 429 || res.status >= 500) && attempt < MAX_ATTEMPTS - 1) {
        await new Promise((r) => setTimeout(r, 300 * 2 ** attempt));
        continue;
      }
      return res;
    } catch (err) {
      lastError = err;
      if (attempt < MAX_ATTEMPTS - 1) {
        await new Promise((r) => setTimeout(r, 300 * 2 ** attempt));
      }
    }
  }

  throw new Error(lastError instanceof Error ? lastError.message : 'SIMAK tidak merespons');
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function slugify(input: string): string {
  const base = input
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, '')
    .trim()
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
  return base.slice(0, 140).replace(/-+$/, '');
}

function extractSimakPhotoEntries(
  item: SimakAchievementItem
): Array<{ key: string; url: string }> {
  const entries: Array<{ key: string; url: string }> = [];
  const seen = new Set<string>();

  if (Array.isArray(item.photos)) {
    for (const p of item.photos) {
      const key = String(p?.key || '').trim();
      const url = String(p?.url || '').trim();
      if (!url) continue;
      const effKey = key || url;
      if (seen.has(effKey)) continue;
      seen.add(effKey);
      entries.push({ key: effKey, url });
      if (entries.length >= 5) return entries;
    }
  }

  if (entries.length === 0 && Array.isArray(item.photo_urls)) {
    for (const rawUrl of item.photo_urls) {
      const url = String(rawUrl || '').trim();
      if (!url || seen.has(url)) continue;
      seen.add(url);
      entries.push({ key: url, url });
      if (entries.length >= 5) return entries;
    }
  }

  if (entries.length === 0) {
    const key = String(item.photo_key || '').trim();
    const url = String(item.photo_url || '').trim();
    if (url) {
      entries.push({ key: key || url, url });
    }
  }

  return entries;
}

async function downloadAndSaveAchievementPhoto(
  photoUrl: string,
  externalId: string,
  photoKey: string
): Promise<{ path: string; downloaded: boolean } | null> {
  try {
    const uploadRoot = process.env.UPLOAD_DIR || path.join(process.cwd(), 'public', 'uploads');
    const targetDir = path.join(uploadRoot, 'prestasi');
    await fs.mkdir(targetDir, { recursive: true });

    const shortHash = crypto.createHash('sha1').update(photoKey).digest('hex').slice(0, 8);
    const safeId = externalId.replace(/[^a-zA-Z0-9_-]/g, '');
    const fileName = `simak-prestasi-${safeId}-${shortHash}.webp`;
    const fullPath = path.join(targetDir, fileName);

    try {
      const stat = await fs.stat(fullPath);
      if (stat.size > 0) {
        return { path: `/uploads/prestasi/${fileName}`, downloaded: false };
      }
    } catch {
      // belum ada di disk, lanjut unduh
    }

    const res = await fetch(photoUrl, {
      cache: 'no-store',
      signal: AbortSignal.timeout(15_000),
    });
    if (!res.ok) return null;

    const contentType = res.headers.get('content-type') || '';
    if (!contentType.startsWith('image/')) return null;

    const arrayBuf = await res.arrayBuffer();
    if (arrayBuf.byteLength === 0 || arrayBuf.byteLength > 12 * 1024 * 1024) return null;

    const outBuffer = await sharp(Buffer.from(arrayBuf))
      .rotate()
      .resize({ width: 1200, height: 1200, fit: 'inside', withoutEnlargement: true })
      .webp({ quality: 84 })
      .toBuffer();

    await fs.writeFile(fullPath, outBuffer);

    return { path: `/uploads/prestasi/${fileName}`, downloaded: true };
  } catch (err) {
    console.warn(`Gagal mengunduh foto dokumentasi prestasi SIMAK ${externalId}:`, err);
    return null;
  }
}

function formatStudentList(students?: SimakAchievementStudent[]): string {
  if (!Array.isArray(students) || students.length === 0) return '';
  const formatted: string[] = [];
  for (const s of students) {
    const name = String(s?.name || '').trim();
    if (!name) continue;
    const cls = String(s?.class_name || '').trim();
    formatted.push(cls ? `${name} (${cls})` : name);
  }
  return formatted.join(', ');
}

function extractExistingNotesHtml(existingContent: string): string {
  if (!existingContent) return '';
  const match = existingContent.match(
    /<h3>\s*Detail Prestasi\s*<\/h3>\s*<ul>[\s\S]*?<\/ul>([\s\S]*)/i
  );
  if (!match) return '';
  return match[1]
    .replace(
      /<p>\s*Capaian ini merupakan bagian dari dokumentasi prestasi terverifikasi[\s\S]*?<\/p>\s*$/i,
      ''
    )
    .trim();
}

function buildAchievementArticle(
  item: SimakAchievementItem,
  preservedNotesHtml = ''
): {
  title: string;
  excerpt: string;
  content: string;
  unit: string;
} {
  const title = String(item.title || '').trim().replace(/\s+/g, ' ').slice(0, 185);
  const eventName = String(item.event_name || '').trim().replace(/\s+/g, ' ');
  const organizer = String(item.organizer || '').trim().replace(/\s+/g, ' ');
  const levelLabel = String(item.level_label || '').trim();
  const rank = String(item.rank || '').trim();
  const fieldLabel = String(item.field_category_label || '').trim();
  const partLabel = String(item.participation_type_label || '').trim();
  const extraName = String(item.extracurricular_name || '').trim();
  const pembinaNames = Array.isArray(item.pembina_names)
    ? item.pembina_names.map((n) => String(n || '').trim()).filter((n) => n && n !== '—')
    : [];
  const studentDisplay = formatStudentList(item.students);
  const description = String(item.description || '').trim();

  const subjectText = studentDisplay || 'Peserta didik SMA Negeri 1 Gianyar';
  const organizerClause = organizer ? ` yang diselenggarakan oleh ${escapeHtml(organizer)}` : '';
  const levelClause =
    levelLabel && levelLabel !== '—' ? ` tingkat ${escapeHtml(levelLabel)}` : '';

  const introParagraph = `<p><strong>Gianyar</strong> — ${escapeHtml(
    subjectText
  )} menorehkan prestasi membanggakan pada capaian <strong>${escapeHtml(
    title
  )}</strong>${levelClause}${organizerClause}.</p>`;

  const detailRows: Array<[string, string]> = [];
  if (studentDisplay) detailRows.push(['Peraih Prestasi', studentDisplay]);
  if (rank) detailRows.push(['Peringkat / Capaian', rank]);
  if (levelLabel && levelLabel !== '—') detailRows.push(['Tingkat', levelLabel]);
  if (fieldLabel && fieldLabel !== 'Lainnya') detailRows.push(['Bidang', fieldLabel]);
  if (partLabel) detailRows.push(['Kepesertaan', partLabel]);
  if (eventName && eventName.toLowerCase() !== title.toLowerCase()) {
    detailRows.push(['Ajang / Lomba', eventName]);
  }
  if (organizer) detailRows.push(['Penyelenggara', organizer]);
  if (extraName) detailRows.push(['Ekstrakurikuler', extraName]);
  if (pembinaNames.length > 0) detailRows.push(['Guru Pembina', pembinaNames.join(', ')]);

  const listItemsHtml = detailRows
    .map(([label, val]) => `  <li><strong>${escapeHtml(label)}:</strong> ${escapeHtml(val)}</li>`)
    .join('\n');

  const detailsBlock = listItemsHtml
    ? `\n<h3>Detail Prestasi</h3>\n<ul>\n${listItemsHtml}\n</ul>`
    : '';

  const descriptionParagraphs = description
    ? `\n<h3>Catatan Kegiatan</h3>\n${description
        .split(/\r?\n+/)
        .map((line) => line.trim())
        .filter(Boolean)
        .map((line) => `<p>${escapeHtml(line)}</p>`)
        .join('\n')}`
    : preservedNotesHtml
      ? `\n${preservedNotesHtml}`
      : '';

  const closingParagraph =
    '\n<p>Capaian ini merupakan bagian dari dokumentasi prestasi terverifikasi siswa SMA Negeri 1 Gianyar.</p>';

  const content = `${introParagraph}${detailsBlock}${descriptionParagraphs}${closingParagraph}`;

  const excerptParts = [
    studentDisplay || title,
    rank && !title.toLowerCase().includes(rank.toLowerCase()) ? rank : '',
    levelLabel && levelLabel !== '—' && !title.toLowerCase().includes(levelLabel.toLowerCase())
      ? `Tingkat ${levelLabel}`
      : '',
    organizer ? `Penyelenggara: ${organizer}` : '',
  ].filter(Boolean);
  const rawExcerpt = excerptParts.join(' • ') || title;
  const excerpt =
    rawExcerpt.length > 165 ? rawExcerpt.slice(0, 162).replace(/\s+\S*$/, '') + '…' : rawExcerpt;

  return {
    title,
    excerpt,
    content,
    unit: extraName || 'Prestasi Siswa',
  };
}

function resolveUniqueSlug(
  title: string,
  externalId: string,
  usedSlugs: Set<string>,
  currentSlug?: string
): string {
  if (currentSlug) return currentSlug;
  const base = slugify(title) || `prestasi-${externalId.slice(-6)}`;
  if (!usedSlugs.has(base)) {
    usedSlugs.add(base);
    return base;
  }
  const suffix = externalId.replace(/^simak-ach-/, '').slice(0, 6) || Date.now().toString().slice(-5);
  let candidate = `${base.slice(0, 130)}-${suffix}`;
  let counter = 2;
  while (usedSlugs.has(candidate)) {
    candidate = `${base.slice(0, 126)}-${suffix}-${counter++}`;
  }
  usedSlugs.add(candidate);
  return candidate;
}

function hasValidSyncSecret(req: Request): boolean {
  const configured = String(process.env.WEB_DOSMAN_SYNC_SECRET || process.env.SIMAK_API_KEY || '').trim();
  const provided = String(req.headers.get('x-sync-secret') || '').trim();
  if (!configured || !provided) return false;
  const a = Buffer.from(configured);
  const b = Buffer.from(provided);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

function sameDateValue(a?: Date | string | null, b?: Date | string | null): boolean {
  const ta = a ? new Date(a).toISOString().slice(0, 10) : '';
  const tb = b ? new Date(b).toISOString().slice(0, 10) : '';
  return ta === tb;
}

export async function POST(req: Request) {
  const secretAuthorized = hasValidSyncSecret(req);
  if (!secretAuthorized) {
    const admin = await requireAdmin();
    if (!admin) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    if (!canManageGlobalAdmin(admin.role, admin.unit, admin.externalRole)) {
      return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
    }
  }

  const baseUrl = String(process.env.SIMAK_API_BASE_URL || '').trim();
  const apiKey = String(process.env.SIMAK_API_KEY || '').trim();
  if (!baseUrl || !apiKey) {
    return NextResponse.json(
      { error: 'Konfigurasi SIMAK_API_BASE_URL atau SIMAK_API_KEY belum tersedia.' },
      { status: 503 }
    );
  }

  try {
    const response = await fetchSimakAchievements(baseUrl, apiKey);
    if (!response.ok) {
      return NextResponse.json(
        { error: `Permintaan data prestasi ke SIMAK ditolak (HTTP ${response.status}).` },
        { status: 502 }
      );
    }

    let body: unknown;
    try {
      body = await response.json();
    } catch {
      return NextResponse.json({ error: 'Respons SIMAK bukan JSON yang valid' }, { status: 502 });
    }

    if (!isValidPayload(body)) {
      return NextResponse.json(
        { error: 'Struktur respons data prestasi SIMAK tidak valid' },
        { status: 502 }
      );
    }

    const list = body.achievements;
    if (list.length === 0) {
      return NextResponse.json({
        ok: true,
        totalSimak: 0,
        created: 0,
        updated: 0,
        skipped: 0,
        photosUpdated: 0,
        syncedAt: body.synced_at || new Date().toISOString(),
      });
    }

    const syncedAt = new Date();
    let created = 0;
    let updated = 0;
    let skipped = 0;
    let photosUpdated = 0;

    if (isLocalFallbackMode()) {
      const store = readLocalStore();
      const rows = [...store.posts];
      const usedSlugs = new Set(rows.map((r) => r.slug));
      const nowIso = syncedAt.toISOString();

      for (const item of list) {
        const extId = item.external_id.trim();
        const photoKey = String(item.photo_key || '').trim();
        const photoUrlFromSimak = String(item.photo_url || '').trim();
        const existing = rows.find((r) => r.externalId === extId) || null;

        let nextCover = existing?.coverImage || DEFAULT_COVER;
        let nextPhotoKey = existing?.simakPhotoKey || '';

        if (photoKey && photoUrlFromSimak) {
          const needsDownload =
            !existing ||
            existing.simakPhotoKey !== photoKey ||
            !existing.coverImage ||
            !existing.coverImage.startsWith('/uploads/prestasi/');
          if (needsDownload) {
            const saved = await downloadAndSaveAchievementPhoto(photoUrlFromSimak, extId, photoKey);
            if (saved) {
              nextCover = saved.path;
              nextPhotoKey = photoKey;
              if (saved.downloaded) photosUpdated++;
            }
          }
        }

        const simDescription = String(item.description || '').trim();
        const existingContent = existing?.content || '';
        const usesStandardTemplate =
          !existingContent || /<h3>\s*Detail Prestasi\s*<\/h3>/i.test(existingContent);
        const preservedNotesHtml =
          !simDescription && existingContent ? extractExistingNotesHtml(existingContent) : '';
        const article = buildAchievementArticle(item, preservedNotesHtml);
        const finalContent =
          existing && !usesStandardTemplate && !simDescription ? existingContent : article.content;
        const isCurated = Boolean(item.is_curated || item.curation_status === 'curated');
        const parsedDate = parseEventDateInput(item.achievement_date);
        const eventStartIso = parsedDate ? parsedDate.toISOString() : null;
        const publishedIso = eventStartIso || existing?.publishedAt || nowIso;

        if (existing) {
          existing.title = article.title;
          existing.excerpt = article.excerpt;
          existing.content = finalContent;
          existing.category = 'Prestasi';
          existing.coverImage = nextCover;
          existing.status = 'published';
          existing.unit = article.unit;
          existing.authorName = 'SIMAK DOSMAN';
          existing.eventStartDate = eventStartIso;
          existing.publishedAt = publishedIso;
          existing.externalSource = 'simak';
          existing.simakPhotoKey = nextPhotoKey;
          existing.isCurated = isCurated;
          existing.updatedAt = nowIso;
          updated++;
        } else {
          const nextId = store.nextIds.post++;
          rows.push({
            id: nextId,
            slug: resolveUniqueSlug(article.title, extId, usedSlugs),
            title: article.title,
            excerpt: article.excerpt,
            content: article.content,
            category: 'Prestasi',
            coverImage: nextCover,
            status: 'published',
            eventStartDate: eventStartIso,
            eventEndDate: null,
            publishedAt: publishedIso,
            authorId: null,
            authorName: 'SIMAK DOSMAN',
            reviewedBy: 'SIMAK DOSMAN',
            reviewNote: '',
            unit: article.unit,
            externalSource: 'simak',
            externalId: extId,
            simakPhotoKey: nextPhotoKey,
            isCurated,
            createdAt: nowIso,
            updatedAt: nowIso,
          });
          created++;
        }
      }

      store.posts = rows;
      writeLocalStore(store);

      return NextResponse.json({
        ok: true,
        totalSimak: list.length,
        created,
        updated,
        photosUpdated,
        syncedAt: body.synced_at || nowIso,
      });
    }

    const existingPosts = await prisma.post.findMany({
      select: {
        id: true,
        slug: true,
        title: true,
        excerpt: true,
        content: true,
        category: true,
        status: true,
        unit: true,
        eventStartDate: true,
        coverImage: true,
        externalId: true,
        simakPhotoKey: true,
        isCurated: true,
        publishedAt: true,
      },
    });
    const usedSlugs = new Set(existingPosts.map((p) => p.slug));
    const byExternalId = new Map<string, (typeof existingPosts)[number]>();
    for (const p of existingPosts) {
      if (p.externalId) byExternalId.set(p.externalId, p);
    }

    for (const item of list) {
      const extId = item.external_id.trim();
      const photoEntries = extractSimakPhotoEntries(item);
      const rawCombinedPhotoKey = photoEntries.map((p) => p.key).join('|');
      const combinedPhotoKey = rawCombinedPhotoKey
        ? rawCombinedPhotoKey.length <= 180
          ? rawCombinedPhotoKey
          : `sha1:${crypto.createHash('sha1').update(rawCombinedPhotoKey).digest('hex')}`
        : '';
      const existing = byExternalId.get(extId) || null;

      const savedLocalPhotos: string[] = [];
      for (const entry of photoEntries) {
        const saved = await downloadAndSaveAchievementPhoto(entry.url, extId, entry.key);
        if (saved) {
          savedLocalPhotos.push(saved.path);
          if (saved.downloaded) photosUpdated++;
        }
      }

      let nextCover = existing?.coverImage || DEFAULT_COVER;
      const nextPhotoKey = combinedPhotoKey || existing?.simakPhotoKey || '';

      if (savedLocalPhotos.length > 0) {
        const adminChoseCustomOrListedCover =
          Boolean(existing?.coverImage) &&
          (savedLocalPhotos.includes(existing!.coverImage) ||
            (existing!.coverImage !== DEFAULT_COVER &&
              !existing!.coverImage.startsWith('/uploads/prestasi/simak-prestasi-')));
        if (!adminChoseCustomOrListedCover) {
          nextCover = savedLocalPhotos[0];
        }
      }

      const simDescription = String(item.description || '').trim();
      const existingContent = existing?.content || '';
      const usesStandardTemplate =
        !existingContent || /<h3>\s*Detail Prestasi\s*<\/h3>/i.test(existingContent);
      const preservedNotesHtml =
        !simDescription && existingContent ? extractExistingNotesHtml(existingContent) : '';
      const article = buildAchievementArticle(item, preservedNotesHtml);
      const finalContent =
        existing && !usesStandardTemplate && !simDescription ? existingContent : article.content;
      const isCurated = Boolean(item.is_curated || item.curation_status === 'curated');
      const parsedDate = parseEventDateInput(item.achievement_date);
      const publishedAt = parsedDate || existing?.publishedAt || syncedAt;

      let targetPostId: number;

      if (existing) {
        targetPostId = existing.id;
        // Pertahankan status yang dipilih admin (mis. jika admin sengaja memindahkan ke draft/rejected)
        const preservedStatus = existing.status || 'published';
        const unchanged =
          existing.title === article.title &&
          existing.excerpt === article.excerpt &&
          existing.content === finalContent &&
          existing.category === 'Prestasi' &&
          existing.coverImage === nextCover &&
          existing.unit === article.unit &&
          existing.simakPhotoKey === nextPhotoKey &&
          Boolean(existing.isCurated) === isCurated &&
          sameDateValue(existing.eventStartDate, parsedDate);

        if (unchanged) {
          skipped++;
        } else {
          await prisma.post.update({
            where: { id: existing.id },
            data: {
              title: article.title,
              excerpt: article.excerpt,
              content: finalContent,
              category: 'Prestasi',
              coverImage: nextCover,
              status: preservedStatus,
              unit: article.unit,
              authorName: 'SIMAK DOSMAN',
              reviewedBy: 'SIMAK DOSMAN',
              eventStartDate: parsedDate,
              eventEndDate: null,
              publishedAt,
              externalSource: 'simak',
              simakPhotoKey: nextPhotoKey,
              isCurated,
            },
          });
          updated++;
        }
      } else {
        const slug = resolveUniqueSlug(article.title, extId, usedSlugs);
        const createdPost = await prisma.post.create({
          data: {
            slug,
            title: article.title,
            excerpt: article.excerpt,
            content: article.content,
            category: 'Prestasi',
            coverImage: nextCover,
            status: 'published',
            unit: article.unit,
            authorName: 'SIMAK DOSMAN',
            reviewedBy: 'SIMAK DOSMAN',
            reviewNote: '',
            eventStartDate: parsedDate,
            eventEndDate: null,
            publishedAt,
            externalSource: 'simak',
            externalId: extId,
            simakPhotoKey: nextPhotoKey,
            isCurated,
          },
          select: { id: true },
        });
        targetPostId = createdPost.id;
        created++;
      }

      // Simpan semua foto kegiatan (hingga 5) sebagai GalleryItem terhubung ke post ini
      // agar Admin Web dapat memilih foto mana yang dijadikan cover dan tampil di galeri prestasi.
      if (savedLocalPhotos.length > 0) {
        const existingGalleries = await prisma.galleryItem.findMany({
          where: { postId: targetPostId },
          select: { imageUrl: true },
        });
        const existingUrls = new Set(existingGalleries.map((g) => g.imageUrl));
        const eventDateVal = parsedDate || publishedAt;
        const yearVal = eventDateVal.getFullYear();

        for (let idx = 0; idx < savedLocalPhotos.length; idx++) {
          const imgPath = savedLocalPhotos[idx];
          if (existingUrls.has(imgPath)) continue;
          await prisma.galleryItem.create({
            data: {
              album: 'Prestasi Siswa',
              title:
                savedLocalPhotos.length > 1
                  ? `${article.title} (Foto ${idx + 1})`
                  : article.title,
              imageUrl: imgPath,
              year: yearVal,
              eventDate: eventDateVal,
              status: 'published',
              authorName: 'SIMAK DOSMAN',
              reviewedBy: 'SIMAK DOSMAN',
              reviewNote: '',
              unit: article.unit,
              sortOrder: idx,
              postId: targetPostId,
            },
          });
        }
      }
    }

    return NextResponse.json({
      ok: true,
      totalSimak: list.length,
      created,
      updated,
      skipped,
      photosUpdated,
      syncedAt: body.synced_at || syncedAt.toISOString(),
    });
  } catch (err) {
    console.error('POST /api/sync/simak-achievements error:', err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'Gagal menarik data prestasi dari SIMAK.' },
      { status: 500 }
    );
  }
}
