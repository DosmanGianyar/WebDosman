export interface PaginationResult<T> {
  currentPage: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
  startIndex: number;
  endIndex: number;
  startItem: number;
  endItem: number;
  pageItems: T[];
}

export function parsePageParam(raw?: string | string[] | number | null): number {
  const first = Array.isArray(raw) ? raw[0] : raw;
  if (first === undefined || first === null || first === '') return 1;
  const num = Number(first);
  if (!Number.isFinite(num) || num < 1) return 1;
  return Math.floor(num);
}

export function paginateItems<T>(
  items: T[],
  page: number,
  pageSize: number
): PaginationResult<T> {
  const safeSize = Math.max(1, Math.floor(pageSize) || 12);
  const totalItems = items.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / safeSize));
  const rawPage = Number.isFinite(page) ? Math.floor(page) : 1;
  const currentPage = Math.min(Math.max(1, rawPage), totalPages);
  const startIndex = (currentPage - 1) * safeSize;
  const endIndex = Math.min(startIndex + safeSize, totalItems);
  const startItem = totalItems === 0 ? 0 : startIndex + 1;
  const endItem = endIndex;
  const pageItems = items.slice(startIndex, endIndex);

  return {
    currentPage,
    pageSize: safeSize,
    totalItems,
    totalPages,
    startIndex,
    endIndex,
    startItem,
    endItem,
    pageItems,
  };
}

export function getPaginationRange(
  currentPage: number,
  totalPages: number
): Array<number | 'ellipsis'> {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, idx) => idx + 1);
  }

  const safeCurrent = Math.min(Math.max(1, currentPage), totalPages);
  const range: Array<number | 'ellipsis'> = [1];

  let start = Math.max(2, safeCurrent - 1);
  let end = Math.min(totalPages - 1, safeCurrent + 1);

  if (safeCurrent <= 3) {
    start = 2;
    end = 4;
  } else if (safeCurrent >= totalPages - 2) {
    start = totalPages - 3;
    end = totalPages - 1;
  }

  if (start > 2) {
    range.push('ellipsis');
  }
  for (let p = start; p <= end; p++) {
    range.push(p);
  }
  if (end < totalPages - 1) {
    range.push('ellipsis');
  }

  range.push(totalPages);
  return range;
}
