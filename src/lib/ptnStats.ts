export interface PtnCampusEntry {
  name: string;
  count: number;
}

export interface PtnYearRecord {
  id: string;
  year: string;
  snbp: number;
  snbt: number;
  mandiri: number;
  kedinasan: number;
  note: string;
  campuses: PtnCampusEntry[];
}

export function parsePtnRecords(raw?: string | null): PtnYearRecord[] {
  if (!raw || !raw.trim()) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const items: PtnYearRecord[] = [];
    for (let i = 0; i < parsed.length; i++) {
      const row = parsed[i];
      if (!row || typeof row !== 'object') continue;
      const obj = row as Record<string, unknown>;
      const year = String(obj.year || '').trim();
      if (!year) continue;
      const rawCampuses = Array.isArray(obj.campuses) ? obj.campuses : [];
      const campuses: PtnCampusEntry[] = [];
      for (const c of rawCampuses) {
        if (!c || typeof c !== 'object') continue;
        const cObj = c as Record<string, unknown>;
        const name = String(cObj.name || '').trim();
        const count = Math.max(0, Math.round(Number(cObj.count) || 0));
        if (name && count > 0) {
          campuses.push({ name, count });
        }
      }
      campuses.sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
      items.push({
        id: String(obj.id || `ptn-${year}-${i + 1}`),
        year,
        snbp: Math.max(0, Math.round(Number(obj.snbp) || 0)),
        snbt: Math.max(0, Math.round(Number(obj.snbt) || 0)),
        mandiri: Math.max(0, Math.round(Number(obj.mandiri) || 0)),
        kedinasan: Math.max(0, Math.round(Number(obj.kedinasan) || 0)),
        note: String(obj.note || '').trim(),
        campuses,
      });
    }
    items.sort((a, b) => b.year.localeCompare(a.year));
    return items;
  } catch {
    return [];
  }
}

/**
 * Parse teks baris kampus format "Nama Kampus: Jumlah" (atau "Nama Kampus - Jumlah").
 */
export function parseCampusLines(text: string): PtnCampusEntry[] {
  const lines = text.split(/\r?\n/);
  const result: PtnCampusEntry[] = [];
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;
    const match = line.match(/^(.+?)[\s]*[:=\-–]\s*(\d+)\s*$/);
    if (match) {
      const name = match[1].trim();
      const count = Math.max(0, Math.round(Number(match[2]) || 0));
      if (name && count > 0) {
        result.push({ name, count });
      }
    }
  }
  result.sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
  return result;
}
