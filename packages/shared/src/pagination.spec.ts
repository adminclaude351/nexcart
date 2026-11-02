import { normalizePageRequest, pageOffset, toPage } from './pagination';

describe('pagination', () => {
  it('clamps page and limit', () => {
    expect(normalizePageRequest(0, 1000)).toEqual({ page: 1, limit: 100 });
    expect(normalizePageRequest(undefined, undefined)).toEqual({ page: 1, limit: 20 });
  });

  it('computes offset for 1-based pages', () => {
    expect(pageOffset({ page: 1, limit: 20 })).toBe(0);
    expect(pageOffset({ page: 3, limit: 10 })).toBe(20);
  });

  it('builds a page envelope', () => {
    expect(toPage([1, 2], 41, { page: 1, limit: 20 }).totalPages).toBe(3);
    expect(toPage([], 0, { page: 1, limit: 20 }).totalPages).toBe(1);
  });
});
