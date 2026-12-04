import { percentOf } from '@nexcart/shared';
import type { Coupon } from './coupon.entity';

/** Discount a coupon gives on a subtotal, in minor units. Never exceeds the subtotal. */
export function couponDiscount(coupon: Coupon, subtotalMinor: number): number {
  if (subtotalMinor < coupon.minSubtotalMinor) return 0;
  let discount = coupon.type === 'percent' ? percentOf(subtotalMinor, coupon.value) : coupon.value;
  if (coupon.maxDiscountMinor !== null) discount = Math.min(discount, coupon.maxDiscountMinor);
  return Math.min(discount, subtotalMinor);
}
