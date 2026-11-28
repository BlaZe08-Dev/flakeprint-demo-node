import { describe, expect, it } from 'vitest';
import { OutOfStockError } from '../src/inventory.ts';
import { HOLD_MS, Orders, ValidationError } from '../src/orders.ts';

describe('orders', () => {
  it('prices an order from the catalog', async () => {
    const order = await new Orders().create([{ sku: 'SKU-MUG', qty: 1 }, { sku: 'SKU-PEN', qty: 2 }]);
    expect(order.status).toBe('awaiting_payment');
    expect(order.totals.subtotal).toBe(1200 + 2 * 600);
  });

  it('rejects unknown SKUs and empty orders', async () => {
    await expect(new Orders().create([{ sku: 'SKU-NOPE', qty: 1 }])).rejects.toThrow(ValidationError);
    await expect(new Orders().create([])).rejects.toThrow(ValidationError);
  });

  it('refuses an order larger than the stock', async () => {
    await expect(new Orders().create([{ sku: 'SKU-MUG', qty: 1000 }])).rejects.toThrow(OutOfStockError);
  });

  it('holds stock for 15 minutes', async () => {
    // FLAKY (demo): date/time dependence. The test reads the clock itself, then the order is created
    // ~300 ms later (risk check) and expiresAt is cut to whole seconds. When the second ticks over in
    // between (about 1 run in 3) the two times differ by one second.
    const expected = new Date(Date.now() + HOLD_MS);
    expected.setMilliseconds(0);
    const order = await new Orders().create([{ sku: 'SKU-MUG', qty: 1 }]);
    expect(order.expiresAt).toBe(expected.toISOString());
  });
});
