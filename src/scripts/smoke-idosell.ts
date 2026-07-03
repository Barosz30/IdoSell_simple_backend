import { searchOrdersPage, extractProductsCost } from "../idosell/orders";
import { getDocuments, getDocumentKey } from "../idosell/documents";

async function main() {
  console.log("1) Search orders, page 0...");
  const search = await searchOrdersPage(0, 10);

  console.log({
    count: search.Results?.length ?? 0,
    resultsNumberAll: search.resultsNumberAll,
    resultsNumberPage: search.resultsNumberPage,
  });

  const first = search.Results?.[0];
  if (!first) {
    console.log("Brak zamówień na demo — to też jest wynik testu.");
    return;
  }

  console.log("2) Pierwsze zamówienie:", {
    orderId: first.orderId,
    orderSerialNumber: first.orderSerialNumber,
    productsCost: extractProductsCost(first),
  });

  console.log("3) Dokumenty sales_confirmation...");
  const confirmations = await getDocuments(
    first.orderSerialNumber,
    "sales_confirmation",
  );
  console.log(
    confirmations.map((d) => ({
      key: getDocumentKey(d),
      id: d.id,
      documentId: d.documentId,
      type: d.documentType,
    })),
  );

  console.log("4) Dokumenty vat_invoice...");
  const invoices = await getDocuments(
    first.orderSerialNumber,
    "vat_invoice",
  );
  console.log(
    invoices.map((d) => ({
      key: getDocumentKey(d),
      id: d.id,
      documentId: d.documentId,
      type: d.documentType,
    })),
  );

  console.log("5) Koszt produktów (pierwsze 3 zamówienia):");
  search.Results?.slice(0, 3).forEach((o) => {
    console.log(o.orderId, extractProductsCost(o));
  });
}

main().catch((err) => {
  console.error("Smoke test failed:", err);
  process.exit(1);
});