import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { parseProductsCost } from "./productsCost";

describe("parseProductsCost", () => {
  it("accepts valid numbers", () => {
    assert.equal(parseProductsCost(123.4), "123.40");
    assert.equal(parseProductsCost("99.9"), "99.90");
    assert.equal(parseProductsCost(0), "0.00");
  });

  it("accepts null", () => {
    assert.equal(parseProductsCost(null), null);
  });

  it("rejects negative values", () => {
    assert.throws(() => parseProductsCost(-1), /INVALID_PRODUCTS_COST/);
  });

  it("rejects non-numeric values", () => {
    assert.throws(() => parseProductsCost("abc"), /INVALID_PRODUCTS_COST/);
    assert.throws(() => parseProductsCost({}), /INVALID_PRODUCTS_COST/);
  });
});
