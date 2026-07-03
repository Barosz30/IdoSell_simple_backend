import { Entity, PrimaryColumn, Column, OneToMany } from "typeorm";
import { Document } from "./Document";

@Entity("orders")
export class Order {
  @PrimaryColumn({ type: "varchar" })
  id!: string;

  @Column({ name: "serial_number", type: "int", unique: true })
  serialNumber!: number;

  @Column({
    name: "products_cost",
    type: "decimal",
    precision: 12,
    scale: 2,
    nullable: true,
  })
  productsCost!: string | null;

  @Column({ name: "synced_at", type: "timestamptz" })
  syncedAt!: Date;

  @OneToMany(() => Document, (doc) => doc.order)
  documents!: Document[];

  @Column({ name: "cost_manually_edited", type: "boolean", default: false })
  costManuallyEdited!: boolean;
}
