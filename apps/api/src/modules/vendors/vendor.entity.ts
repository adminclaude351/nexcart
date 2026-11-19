import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from 'typeorm';

export type KycStatus = 'pending' | 'submitted' | 'approved' | 'rejected';

@Entity('vendors')
export class Vendor {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'owner_user_id', type: 'uuid', unique: true })
  ownerUserId: string;

  @Column({ name: 'display_name' })
  displayName: string;

  @Column({ unique: true })
  slug: string;

  @Column({ name: 'kyc_status', type: 'varchar', default: 'pending' })
  kycStatus: KycStatus;

  @Column({ name: 'gstin', type: 'varchar', nullable: true })
  gstin: string | null;

  /** Platform commission in basis points; overrides PLATFORM_COMMISSION_BPS when set. */
  @Column({ name: 'commission_bps', type: 'int', nullable: true })
  commissionBps: number | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;
}
