export function buildSimakApiUrl(path: string, rawBaseUrl = process.env.SIMAK_API_BASE_URL || ''): string {
  const trimmedBase = String(rawBaseUrl || '').trim().replace(/\/+$/, '');
  if (!trimmedBase) return '';

  const normalizedBase = /\/api$/i.test(trimmedBase) ? trimmedBase : `${trimmedBase}/api`;
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  return `${normalizedBase}${normalizedPath}`;
}

export function parseUnits(unitStr?: string | null): string[] {
  if (!unitStr) return [];
  const seen = new Set<string>();
  const result: string[] = [];

  for (const part of String(unitStr).split(',')) {
    const clean = part.trim();
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(clean);
  }

  return result;
}

export function formatUnits(units: Iterable<string | null | undefined>): string {
  const seen = new Set<string>();
  const result: string[] = [];

  for (const unit of units) {
    for (const clean of parseUnits(unit)) {
      const key = clean.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      result.push(clean);
    }
  }

  return result.join(', ');
}

export function matchesAnyUnit(adminUnit?: string | null, contentUnit?: string | null): boolean {
  const allowed = parseUnits(adminUnit).map((u) => u.toLowerCase());
  const requested = parseUnits(contentUnit).map((u) => u.toLowerCase());
  if (allowed.length === 0 || requested.length === 0) return false;
  return requested.some((unit) => allowed.includes(unit));
}
