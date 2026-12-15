import type { OrderStatus } from '@nexcart/shared';
import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { OrderItem } from './order-item.entity';

export interface ShippingAddressSnapshot {
  recipientName: string;
  line1: string;
  line2?: string | null;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  phone: string;
}

@Entity('orders')
export class Order {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  /** Human readable, e.g. NXC-100245. Backed by the order_number_seq sequence. */
  @Index({ unique: true })
  @Column()
  number: string;

  @Index()
  @Column({ name: 'user_id', type: 'uuid', nullable: true })
  userId: string | null;

  @Column({ name: 'customer_email' })
  customerEmail: string;

  @Index()
  @Column({ type: 'varchar', default: 'pending_payment' })
  status: OrderStatus;

  @Column({ name: 'subtotal_minor', type: 'int' })
  subtotalMinor: number;

  @Column({ name: 'discount_minor', type: 'int', default: 0 })
  discountMinor: number;

  @Column({ name: 'shipping_minor', type: 'int', default: 0 })
  shippingMinor: number;

  @Column({ name: 'total_minor', type: 'int' })
  totalMinor: number;

  @Column({ length: 3, default: 'INR' })
  currency: 'INR' | 'USD';

  @Column({ name: 'coupon_code', type: 'varchar', nullable: true })
  couponCode: string | null;

  @Column({ name: 'shipping_address', type: 'jsonb' })
  shippingAddress: ShippingAddressSnapshot;

  /** One order per payment; the partial unique index is the last line of defence for NEX-257. */
  @Index('uq_orders_payment_id', { unique: true, where: '"payment_id" IS NOT NULL' })
  @Column({ name: 'payment_id', type: 'uuid', nullable: true })
  paymentId: string | null;

  @OneToMany(() => OrderItem, (i) => i.order, { cascade: true })
  items: OrderItem[];

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;
}
