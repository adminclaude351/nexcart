export interface PageRequest {
  /** 1-based page number */
  page: number;
  limit: number;
}

export interface Page<T> {
  items: T[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export const MAX_PAGE_SIZE = 100;

export function normalizePageRequest(page?: number, limit?: number): PageRequest {
  const safeLimit = Math.min(Math.max(Math.trunc(limit ?? 20), 1), MAX_PAGE_SIZE);
  const safePage = Math.max(Math.trunc(page ?? 1), 1);
  return { page: safePage, limit: safeLimit };
}

/** Number of rows to skip for a 1-based page request. */
export function pageOffset({ page, limit }: PageRequest): number {
  return (page - 1) * limit;
}

export function toPage<T>(items: T[], total: number, req: PageRequest): Page<T> {
  return {
    items,
    page: req.page,
    limit: req.limit,
    total,
    totalPages: Math.max(Math.ceil(total / req.limit), 1),
  };
}
