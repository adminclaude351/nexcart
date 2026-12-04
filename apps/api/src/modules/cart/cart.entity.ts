import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { CartItem } from './cart-item.entity';

export type CartStatus = 'active' | 'converted' | 'abandoned';

@Entity('carts')
export class Cart {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @Column({ name: 'user_id', type: 'uuid', nullable: true })
  userId: string | null;

  /** Opaque token held by guest browsers in the `x-cart-token` header. */
  @Index({ unique: true })
  @Column({ name: 'guest_token', type: 'varchar', nullable: true })
  guestToken: string | null;

  @Column({ type: 'varchar', default: 'active' })
  status: CartStatus;

  @Column({ name: 'coupon_code', type: 'varchar', nullable: true })
  couponCode: string | null;

  @Column({ name: 'discount_minor', type: 'int', default: 0 })
  discountMinor: number;

  @OneToMany(() => CartItem, (i) => i.cart, { cascade: true })
  items: CartItem[];

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at', type: 'timestamptz' })
  updatedAt: Date;
}
