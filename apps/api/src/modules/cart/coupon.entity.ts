import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

export type CouponType = 'percent' | 'fixed';

@Entity('coupons')
export class Coupon {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ unique: true })
  code: string;

  @Column({ type: 'varchar' })
  type: CouponType;

  /** Basis points for `percent` coupons, minor units for `fixed` coupons. */
  @Column({ type: 'int' })
  value: number;

  @Column({ name: 'min_subtotal_minor', type: 'int', default: 0 })
  minSubtotalMinor: number;

  @Column({ name: 'max_discount_minor', type: 'int', nullable: true })
  maxDiscountMinor: number | null;

  @Column({ name: 'usage_limit', type: 'int', nullable: true })
  usageLimit: number | null;

  @Column({ name: 'used_count', type: 'int', default: 0 })
  usedCount: number;

  @Column({ name: 'expires_at', type: 'timestamptz', nullable: true })
  expiresAt: Date | null;

  @Column({ name: 'is_active', default: true })
  isActive: boolean;
}
