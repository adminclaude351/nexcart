import { pageWindow, toQuery } from './query';

describe('toQuery', () => {
  it('drops empty values', () => {
    expect(toQuery({ q: 'shoe', page: 2, category: '', sort: undefined })).toBe('?q=shoe&page=2');
    expect(toQuery({})).toBe('');
  });
});

describe('pageWindow', () => {
  it('collapses distant pages', () => {
    expect(pageWindow(5, 10)).toEqual([1, null, 4, 5, 6, null, 10]);
    expect(pageWindow(1, 3)).toEqual([1, 2, 3]);
  });
});
