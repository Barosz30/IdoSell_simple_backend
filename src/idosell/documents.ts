import { idosellRequest } from "./client";
import type { DocumentType, DocumentsResponse, IdoSellDocument } from "./types";

export function isValidIdoSellDocument(doc: IdoSellDocument): boolean {
  if (doc.errors?.faultCode != null) return false;
  if (doc.id != null) return true;
  return Boolean(doc.documentId);
}

export function getDocumentKey(doc: IdoSellDocument): string {
  if (doc.id != null) return String(doc.id);
  if (doc.documentId) return `doc:${doc.documentType}:${doc.documentId}`;
  throw new Error(`Brak identyfikatora dokumentu: ${doc.documentType}`);
}

export async function getDocuments(
  orderSerialNumber: number,
  documentType: DocumentType,
) {
  const res = await idosellRequest<DocumentsResponse>({
    method: "GET",
    path: "/orders/documents",
    query: {
      orderSerialNumber,
      documentType,
    },
  });

  return (res.documents ?? []).filter(isValidIdoSellDocument);
}
