import { Column, CreateDateColumn, Entity, Index, PrimaryGeneratedColumn } from 'typeorm';

/**
 * A card tokenised in the gateway vault (NEX-109). We never see or store the PAN; only the
 * vault token plus display details.
 */
@Entity('saved_cards')
export class SavedCard {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Index()
  @Column({ name: 'user_id', type: 'uuid' })
  userId: string;

  @Column({ name: 'gateway_token', select: false })
  gatewayToken: string;

  @Column()
  brand: string;

  @Column({ length: 4 })
  last4: string;

  @Column({ name: 'exp_month', type: 'int' })
  expMonth: number;

  @Column({ name: 'exp_year', type: 'int' })
  expYear: number;

  @Column({ name: 'is_default', default: false })
  isDefault: boolean;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;
}
