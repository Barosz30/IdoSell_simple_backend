import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { getDocumentKey, isValidIdoSellDocument } from "../idosell/documents";
import type { IdoSellDocument } from "../idosell/types";

describe("isValidIdoSellDocument", () => {
  it("rejects documents with API fault", () => {
    const doc: IdoSellDocument = {
      documentType: "vat_invoice",
      orderSerialNumber: 1,
      errors: { faultCode: 404 },
    };
    assert.equal(isValidIdoSellDocument(doc), false);
  });

  it("accepts documents with numeric id", () => {
    const doc: IdoSellDocument = {
      id: 42,
      documentType: "sales_confirmation",
      orderSerialNumber: 1,
    };
    assert.equal(isValidIdoSellDocument(doc), true);
  });

  it("accepts documents with documentId fallback", () => {
    const doc: IdoSellDocument = {
      documentId: "FV/1/2026",
      documentType: "vat_invoice",
      orderSerialNumber: 1,
    };
    assert.equal(isValidIdoSellDocument(doc), true);
  });
});

describe("getDocumentKey", () => {
  it("uses numeric id when present", () => {
    const doc: IdoSellDocument = {
      id: 7,
      documentType: "vat_invoice",
      orderSerialNumber: 1,
    };
    assert.equal(getDocumentKey(doc), "7");
  });

  it("builds synthetic key from documentId", () => {
    const doc: IdoSellDocument = {
      documentId: "FV/1/2026",
      documentType: "vat_invoice",
      orderSerialNumber: 1,
    };
    assert.equal(getDocumentKey(doc), "doc:vat_invoice:FV/1/2026");
  });
});
