import { MigrationInterface, QueryRunner } from 'typeorm';

export class ProcessedWebhookEvents1797300000000 implements MigrationInterface {
  name = 'ProcessedWebhookEvents1797300000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "public"."IDX_5b3e94bd2aedc184f9ad8c1043"`);
    await queryRunner.query(
      `CREATE TABLE "processed_webhook_events" ("event_id" character varying NOT NULL, "type" character varying NOT NULL, "processed_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_3370770d472af629203588a298b" PRIMARY KEY ("event_id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "uq_orders_payment_id" ON "orders" ("payment_id") WHERE "payment_id" IS NOT NULL`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "public"."uq_orders_payment_id"`);
    await queryRunner.query(`DROP TABLE "processed_webhook_events"`);
    await queryRunner.query(
      `CREATE INDEX "IDX_5b3e94bd2aedc184f9ad8c1043" ON "orders" ("payment_id") `,
    );
  }
}
