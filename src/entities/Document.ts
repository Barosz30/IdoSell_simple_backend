import { Entity, PrimaryColumn, Column, ManyToOne, JoinColumn } from "typeorm";
import { Order } from "./Order";

@Entity("documents")
export class Document {
  @PrimaryColumn({ type: "varchar" })
  id!: string;

  @Column({ name: "order_id", type: "varchar" })
  orderId!: string;

  @Column({ type: "varchar" })
  type!: "sales_confirmation" | "vat_invoice";

  @Column({ name: "idosell_id", type: "int", nullable: true })
  idosellId!: number | null;

  @Column({ name: "document_number", type: "varchar", nullable: true })
  documentNumber!: string | null;

  @ManyToOne(() => Order, (order) => order.documents, { onDelete: "CASCADE" })
  @JoinColumn({ name: "order_id" })
  order!: Order;
}
