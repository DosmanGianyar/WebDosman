export interface DownloadDocumentItem {
  id: string;
  title: string;
  category: string;
  description: string;
  fileUrl: string;
  year: string;
  updatedAt: string;
}

export const DOWNLOAD_CATEGORIES = [
  'SPMB / PPDB',
  'Kalender Akademik',
  'Surat Edaran',
  'Kurikulum & Jadwal',
  'Lainnya',
] as const;

export function parseDownloadDocs(raw?: string | null): DownloadDocumentItem[] {
  if (!raw || !raw.trim()) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const items: DownloadDocumentItem[] = [];
    for (let i = 0; i < parsed.length; i++) {
      const row = parsed[i];
      if (!row || typeof row !== 'object') continue;
      const obj = row as Record<string, unknown>;
      const title = String(obj.title || '').trim();
      const fileUrl = String(obj.fileUrl || '').trim();
      if (!title || !fileUrl) continue;
      items.push({
        id: String(obj.id || `doc-${i + 1}`),
        title,
        category: String(obj.category || 'Lainnya').trim() || 'Lainnya',
        description: String(obj.description || '').trim(),
        fileUrl,
        year: String(obj.year || '').trim(),
        updatedAt: String(obj.updatedAt || '').trim(),
      });
    }
    return items;
  } catch {
    return [];
  }
}
