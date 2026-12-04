import { couponDiscount } from './coupon-math';
import type { Coupon } from './coupon.entity';

const coupon = (over: Partial<Coupon>): Coupon =>
  ({
    id: 'c',
    code: 'X',
    type: 'percent',
    value: 1000,
    minSubtotalMinor: 0,
    maxDiscountMinor: null,
    usageLimit: null,
    usedCount: 0,
    expiresAt: null,
    isActive: true,
    ...over,
  }) as Coupon;

describe('couponDiscount', () => {
  it('applies a percentage in basis points', () => {
    expect(couponDiscount(coupon({ value: 1000 }), 150000)).toBe(15000);
  });

  it('caps at maxDiscountMinor', () => {
    expect(couponDiscount(coupon({ value: 5000, maxDiscountMinor: 20000 }), 100000)).toBe(20000);
  });

  it('returns 0 below the minimum subtotal', () => {
    expect(couponDiscount(coupon({ minSubtotalMinor: 50000 }), 49999)).toBe(0);
  });

  it('never exceeds the subtotal for fixed coupons', () => {
    expect(couponDiscount(coupon({ type: 'fixed', value: 50000 }), 30000)).toBe(30000);
  });
});
