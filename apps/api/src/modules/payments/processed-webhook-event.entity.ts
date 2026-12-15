import { Column, CreateDateColumn, Entity, PrimaryColumn } from 'typeorm';

/**
 * Every gateway event id we have handled. The primary key makes processing exactly-once even when
 * the gateway redelivers or two deliveries race (NEX-257).
 */
@Entity('processed_webhook_events')
export class ProcessedWebhookEvent {
  @PrimaryColumn({ name: 'event_id' })
  eventId: string;

  @Column()
  type: string;

  @CreateDateColumn({ name: 'processed_at', type: 'timestamptz' })
  processedAt: Date;
}
