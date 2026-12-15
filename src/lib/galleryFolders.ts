import type { GalleryDTO } from '@/lib/data';

export interface GalleryFolder {
  key: string;
  title: string;
  album: string;
  year: number;
  coverPhoto: GalleryDTO;
  photos: GalleryDTO[];
  postId: number | null;
  postSlug: string | null;
  postTitle: string | null;
}

/** Bersihkan akhiran nomor urut multi-upload seperti ` (1)` atau ` #2` tanpa menghapus angka tahun 4 digit. */
export function normalizeGalleryBaseTitle(raw: string): string {
  const collapsed = String(raw || '')
    .trim()
    .replace(/\s+/g, ' ');
  if (!collapsed) return '';
  return collapsed
    .replace(/\s*\(\d{1,3}\)\s*$/, '')
    .replace(/\s+#\d{1,3}\s*$/, '')
    .trim();
}

/** Ambil nomor urut akhir judul (`(1)`, `#2`) untuk pengurutan foto di dalam folder. */
export function extractPhotoSequenceNumber(title: string): number | null {
  const trimmed = String(title || '').trim();
  const parenMatch = trimmed.match(/\((\d{1,3})\)\s*$/);
  if (parenMatch) return Number(parenMatch[1]);
  const hashMatch = trimmed.match(/\s+#(\d{1,3})\s*$/);
  if (hashMatch) return Number(hashMatch[1]);
  return null;
}

/** Kelompokkan daftar foto galeri menjadi folder per kegiatan/judul dengan 1 foto cover. */
export function groupGalleriesIntoFolders(items: GalleryDTO[]): GalleryFolder[] {
  const buckets = new Map<
    string,
    {
      key: string;
      title: string;
      album: string;
      year: number;
      photos: GalleryDTO[];
      postId: number | null;
      postSlug: string | null;
      postTitle: string | null;
    }
  >();

  for (const item of items) {
    const album = (item.album || 'Dokumentasi').trim();
    const rawBaseTitle = normalizeGalleryBaseTitle(item.title || item.postTitle || album);
    const cleanTitle = rawBaseTitle || item.postTitle?.trim() || album;

    const key = item.postId
      ? `post:${item.postId}|${album.toLowerCase()}|${item.year}`
      : `title:${cleanTitle.toLowerCase()}|${album.toLowerCase()}|${item.year}`;

    const existing = buckets.get(key);
    if (existing) {
      existing.photos.push(item);
      if (!existing.postSlug && item.postSlug) existing.postSlug = item.postSlug;
      if (!existing.postTitle && item.postTitle) existing.postTitle = item.postTitle;
      if (!existing.title && cleanTitle) existing.title = cleanTitle;
    } else {
      buckets.set(key, {
        key,
        title: cleanTitle,
        album,
        year: item.year,
        photos: [item],
        postId: item.postId ?? null,
        postSlug: item.postSlug ?? null,
        postTitle: item.postTitle ?? null,
      });
    }
  }

  return Array.from(buckets.values()).map((bucket) => {
    const sortedPhotos = [...bucket.photos].sort((a, b) => {
      if (a.sortOrder !== b.sortOrder) return a.sortOrder - b.sortOrder;
      const seqA = extractPhotoSequenceNumber(a.title);
      const seqB = extractPhotoSequenceNumber(b.title);
      if (seqA !== null && seqB !== null && seqA !== seqB) return seqA - seqB;
      if (seqA !== null && seqB === null) return -1;
      if (seqA === null && seqB !== null) return 1;
      return a.id - b.id;
    });

    return {
      key: bucket.key,
      title: bucket.title,
      album: bucket.album,
      year: bucket.year,
      coverPhoto: sortedPhotos[0],
      photos: sortedPhotos,
      postId: bucket.postId,
      postSlug: bucket.postSlug,
      postTitle: bucket.postTitle,
    };
  });
}
