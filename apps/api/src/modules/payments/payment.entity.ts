import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import type { OrderDraft } from '../orders/orders.service';

export type PaymentStatus = 'created' | 'captured' | 'failed' | 'refunded';

@Entity('payments')
export class Payment {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'user_id', type: 'uuid', nullable: true })
  userId: string | null;

  @Column({ name: 'cart_id', type: 'uuid' })
  cartId: string;

  /** Gateway payment intent id, e.g. pi_3Q... */
  @Index({ unique: true })
  @Column({ name: 'intent_id' })
  intentId: string;

  @Column({ name: 'amount_minor', type: 'int' })
  amountMinor: number;

  @Column({ length: 3, default: 'INR' })
  currency: 'INR' | 'USD';

  @Column({ type: 'varchar', default: 'created' })
  status: PaymentStatus;

  /** Cart contents frozen at checkout, so later cart edits cannot change what was paid for. */
  @Column({ name: 'checkout_snapshot', type: 'jsonb' })
  checkoutSnapshot: OrderDraft;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;
}
