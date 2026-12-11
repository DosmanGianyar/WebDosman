export interface SchoolAgendaItem {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  endDate?: string; // YYYY-MM-DD (optional)
  location?: string;
  category?: string;
}

export function parseAgendas(raw?: string | null): SchoolAgendaItem[] {
  if (!raw || !raw.trim()) return [];
  try {
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const items: SchoolAgendaItem[] = [];
    for (let i = 0; i < parsed.length; i++) {
      const row = parsed[i];
      if (!row || typeof row !== 'object') continue;
      const obj = row as Record<string, unknown>;
      const title = String(obj.title || '').trim();
      const date = String(obj.date || '').trim();
      if (!title || !/^\d{4}-\d{2}-\d{2}$/.test(date)) continue;
      const endDateRaw = String(obj.endDate || '').trim();
      items.push({
        id: String(obj.id || `agenda-${i + 1}`),
        title,
        date,
        endDate: /^\d{4}-\d{2}-\d{2}$/.test(endDateRaw) ? endDateRaw : '',
        location: String(obj.location || '').trim(),
        category: String(obj.category || '').trim(),
      });
    }
    items.sort((a, b) => a.date.localeCompare(b.date));
    return items;
  } catch {
    return [];
  }
}

export function getTodayWitaDateString(): string {
  // WITA = UTC+8
  const nowWita = new Date(Date.now() + 8 * 60 * 60 * 1000);
  return nowWita.toISOString().slice(0, 10);
}

export function getUpcomingAgendas(raw?: string | null, limit = 4): SchoolAgendaItem[] {
  const today = getTodayWitaDateString();
  return parseAgendas(raw)
    .filter((item) => (item.endDate || item.date) >= today)
    .slice(0, limit);
}

const MONTH_SHORT_ID = [
  'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun',
  'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des',
];

export function formatAgendaDateBadge(dateStr: string): { day: string; month: string; year: string } {
  const [y, m, d] = dateStr.split('-');
  const monthIdx = Math.max(0, Math.min(11, Number(m) - 1));
  return {
    day: String(Number(d) || d),
    month: MONTH_SHORT_ID[monthIdx] || m,
    year: y || '',
  };
}
