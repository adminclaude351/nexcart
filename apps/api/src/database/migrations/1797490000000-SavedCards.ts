import { MigrationInterface, QueryRunner } from 'typeorm';

export class SavedCards1797490000000 implements MigrationInterface {
  name = 'SavedCards1797490000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "saved_cards" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "user_id" uuid NOT NULL, "gateway_token" character varying NOT NULL, "brand" character varying NOT NULL, "last4" character varying(4) NOT NULL, "exp_month" integer NOT NULL, "exp_year" integer NOT NULL, "is_default" boolean NOT NULL DEFAULT false, "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), CONSTRAINT "PK_00718d0da00daa3aec1e7881cbc" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_4e8d86418013333352e2fed172" ON "saved_cards" ("user_id") `,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "public"."IDX_4e8d86418013333352e2fed172"`);
    await queryRunner.query(`DROP TABLE "saved_cards"`);
  }
}
