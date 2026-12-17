import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

export type PayoutStatus = 'pending' | 'paid';

@Entity('vendor_payouts')
export class VendorPayout {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @Column({ name: 'vendor_id', type: 'uuid' })
  vendorId: string;

  /** Settlement period, half-open: [periodStart, periodEnd). */
  @Column({ name: 'period_start', type: 'date' })
  periodStart: string;

  @Column({ name: 'period_end', type: 'date' })
  periodEnd: string;

  @Column({ name: 'order_count', type: 'int' })
  orderCount: number;

  @Column({ name: 'gross_minor', type: 'int' })
  grossMinor: number;

  @Column({ name: 'commission_minor', type: 'int' })
  commissionMinor: number;

  @Column({ name: 'net_minor', type: 'int' })
  netMinor: number;

  @Column({ name: 'commission_bps', type: 'int' })
  commissionBps: number;

  @Column({ type: 'varchar', default: 'pending' })
  status: PayoutStatus;

  @Column({ name: 'paid_at', type: 'timestamptz', nullable: true })
  paidAt: Date | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;
}
