export function parseProductsCost(value: unknown): string | null {
  if (value === null) return null;
  const num =
    typeof value === "number"
      ? value
      : typeof value === "string"
        ? Number(value)
        : NaN;
  if (!Number.isFinite(num) || num < 0) {
    throw new Error("INVALID_PRODUCTS_COST");
  }
  return num.toFixed(2);
}
