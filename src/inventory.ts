/**
 * In-memory stock levels. Module-level state on purpose: it is the "warehouse" for this process,
 * and it is what test/inventory.test.ts accidentally shares between tests.
 */
const stock = new Map<string, number>([
  ['SKU-MUG', 25],
  ['SKU-LAMP', 2],
  ['SKU-NOTE', 100],
  ['SKU-PEN', 40],
]);

export function available(sku: string): number {
  return stock.get(sku) ?? 0;
}

export function isInStock(sku: string): boolean {
  return available(sku) > 0;
}

export class OutOfStockError extends Error {}

export function reserve(sku: string, qty: number): void {
  const left = available(sku);
  if (qty > left) throw new OutOfStockError(`only ${left} of ${sku} left, wanted ${qty}`);
  stock.set(sku, left - qty);
}

export function release(sku: string, qty: number): void {
  stock.set(sku, available(sku) + qty);
}
