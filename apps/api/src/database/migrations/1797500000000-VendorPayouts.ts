import { MigrationInterface, QueryRunner } from 'typeorm';

export class VendorPayouts1797500000000 implements MigrationInterface {
  name = 'VendorPayouts1797500000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "vendor_payouts" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "vendor_id" uuid NOT NULL, "period_start" date NOT NULL, "period_end" date NOT NULL, "order_count" integer NOT NULL, "gross_minor" integer NOT NULL, "commission_minor" integer NOT NULL, "net_minor" integer NOT NULL, "commission_bps" integer NOT NULL, "status" character varying NOT NULL DEFAULT 'pending', "paid_at" TIMESTAMP WITH TIME ZONE, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_e74c8ca05043a7ae7cf20b4f59e" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_7848ea6f2544c6edc74b625a0c" ON "vendor_payouts" ("vendor_id") `,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "public"."IDX_7848ea6f2544c6edc74b625a0c"`);
    await queryRunner.query(`DROP TABLE "vendor_payouts"`);
  }
}
