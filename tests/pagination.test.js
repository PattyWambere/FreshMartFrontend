import { describe, it, expect } from 'vitest';
import { getPageNumbers, paginateItems } from '../src/utils/pagination.js';

describe('Pagination Helpers', () => {
  it('slices items accurately and clamps out-of-range pages', () => {
    const items = Array.from({ length: 25 }, (_, idx) => idx + 1);

    const page2 = paginateItems(items, 2, 10);
    expect(page2).toEqual({
      pageItems: [11, 12, 13, 14, 15, 16, 17, 18, 19, 20],
      totalItems: 25,
      totalPages: 3,
      safePage: 2,
      startIndex: 11,
      endIndex: 20
    });

    const clamped = paginateItems(items, 9, 10);
    expect(clamped.safePage).toBe(3);
    expect(clamped.pageItems).toEqual([21, 22, 23, 24, 25]);
    expect(clamped.startIndex).toBe(21);
    expect(clamped.endIndex).toBe(25);
  });

  it('handles empty datasets cleanly', () => {
    expect(paginateItems([], 1, 10)).toEqual({
      pageItems: [],
      totalItems: 0,
      totalPages: 1,
      safePage: 1,
      startIndex: 0,
      endIndex: 0
    });
  });

  it('generates compact page numbers with ellipsis for large page counts', () => {
    expect(getPageNumbers(1, 5)).toEqual([1, 2, 3, 4, 5]);
    expect(getPageNumbers(5, 10)).toEqual([1, 'ellipsis-left', 4, 5, 6, 'ellipsis-right', 10]);
  });
});
