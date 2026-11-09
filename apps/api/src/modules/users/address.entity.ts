import { Column, Entity, JoinColumn, ManyToOne, PrimaryGeneratedColumn } from 'typeorm';
import { User } from './user.entity';

@Entity('addresses')
export class Address {
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @Column({ name: 'user_id', type: 'uuid' })
  userId: string;

  @ManyToOne(() => User, (u) => u.addresses, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: User;

  @Column()
  label: string;

  @Column({ name: 'recipient_name' })
  recipientName: string;

  @Column()
  line1: string;

  @Column({ type: 'varchar', nullable: true })
  line2: string | null;

  @Column()
  city: string;

  @Column()
  state: string;

  @Column({ name: 'postal_code' })
  postalCode: string;

  @Column({ length: 2, default: 'IN' })
  country: string;

  @Column()
  phone: string;

  @Column({ name: 'is_default', default: false })
  isDefault: boolean;
}
