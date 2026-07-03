import { In, Not } from "typeorm";
import { AppDataSource } from "../data-source";
import { Order } from "../entities/Order";
import { Document } from "../entities/Document";
import { searchAllOrders, extractProductsCost } from "../idosell/orders";
import { getDocuments, getDocumentKey } from "../idosell/documents";

let syncInProgress = false;

export function isSyncInProgress(): boolean {
  return syncInProgress;
}

export async function syncOrdersFromIdoSell(): Promise<void> {
  if (syncInProgress) {
    console.warn("Sync already in progress, skipping");
    return;
  }

  syncInProgress = true;
  const startedAt = Date.now();

  try {
    const orderRepo = AppDataSource.getRepository(Order);
    const orders = await searchAllOrders();

    for (const apiOrder of orders) {
      const existing = await orderRepo.findOne({
        where: { id: apiOrder.orderId },
      });
      const cost = extractProductsCost(apiOrder);

      const [salesConfirmations, vatInvoices] = await Promise.all([
        getDocuments(apiOrder.orderSerialNumber, "sales_confirmation"),
        getDocuments(apiOrder.orderSerialNumber, "vat_invoice"),
      ]);

      const apiDocs = [...salesConfirmations, ...vatInvoices];
      const apiDocIds = apiDocs.map((doc) => getDocumentKey(doc));

      await AppDataSource.transaction(async (manager) => {
        const txOrderRepo = manager.getRepository(Order);
        const txDocumentRepo = manager.getRepository(Document);

        const order = txOrderRepo.create({
          id: apiOrder.orderId,
          serialNumber: apiOrder.orderSerialNumber,
          productsCost:
            existing?.costManuallyEdited
              ? existing.productsCost
              : cost != null
                ? cost.toFixed(2)
                : null,
          syncedAt: new Date(),
          costManuallyEdited: existing?.costManuallyEdited ?? false,
        });

        await txOrderRepo.save(order);

        for (const apiDoc of apiDocs) {
          await txDocumentRepo.save(
            txDocumentRepo.create({
              id: getDocumentKey(apiDoc),
              orderId: apiOrder.orderId,
              type: apiDoc.documentType,
              idosellId: apiDoc.id ?? null,
              documentNumber: apiDoc.documentId ?? null,
            }),
          );
        }

        if (apiDocIds.length > 0) {
          await txDocumentRepo.delete({
            orderId: apiOrder.orderId,
            id: Not(In(apiDocIds)),
          });
        } else {
          await txDocumentRepo.delete({ orderId: apiOrder.orderId });
        }
      });
    }

    console.log(
      `Sync completed: ${orders.length} orders in ${Date.now() - startedAt}ms`,
    );
  } finally {
    syncInProgress = false;
  }
}
