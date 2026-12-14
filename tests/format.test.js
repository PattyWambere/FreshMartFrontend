import { describe, it, expect } from 'vitest';
import { calculateCartTotals, formatRwf } from '../src/utils/format.js';

describe('FreshMart Frontend Helpers', () => {
  it('formats RWF currency cleanly', () => {
    expect(formatRwf(1500)).toBe('1,500 RWF');
    expect(formatRwf(0)).toBe('0 RWF');
  });

  it('calculates cart totals and caps loyalty redemption', () => {
    const cart = [
      { unitPrice: 1500, quantity: 2 },
      { unitPrice: 700, quantity: 1 }
    ];
    expect(calculateCartTotals(cart, 50, 100)).toEqual({
      subtotal: 3700,
      appliedPoints: 50,
      discount: 2500,
      total: 1200
    });

    expect(calculateCartTotals(cart, 200, 200)).toEqual({
      subtotal: 3700,
      appliedPoints: 74,
      discount: 3700,
      total: 0
    });
  });
});
