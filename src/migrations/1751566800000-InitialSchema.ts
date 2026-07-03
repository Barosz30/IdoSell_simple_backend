import { MigrationInterface, QueryRunner } from "typeorm";

export class InitialSchema1751566800000 implements MigrationInterface {
  name = "InitialSchema1751566800000";

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE "orders" (
        "id" varchar NOT NULL,
        "serial_number" integer NOT NULL,
        "products_cost" decimal(12,2),
        "synced_at" TIMESTAMPTZ NOT NULL,
        "cost_manually_edited" boolean NOT NULL DEFAULT false,
        CONSTRAINT "PK_orders" PRIMARY KEY ("id"),
        CONSTRAINT "UQ_orders_serial_number" UNIQUE ("serial_number")
      )
    `);
    await queryRunner.query(`
      CREATE TABLE "documents" (
        "id" varchar NOT NULL,
        "order_id" varchar NOT NULL,
        "type" varchar NOT NULL,
        "idosell_id" integer,
        "document_number" varchar,
        CONSTRAINT "PK_documents" PRIMARY KEY ("id"),
        CONSTRAINT "FK_documents_order" FOREIGN KEY ("order_id")
          REFERENCES "orders"("id") ON DELETE CASCADE
      )
    `);
    await queryRunner.query(`
      CREATE INDEX "IDX_documents_order_id" ON "documents" ("order_id")
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`DROP INDEX "IDX_documents_order_id"`);
    await queryRunner.query(`DROP TABLE "documents"`);
    await queryRunner.query(`DROP TABLE "orders"`);
  }
}
