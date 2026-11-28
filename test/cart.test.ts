import { describe, expect, it } from 'vitest';
import { SHIPPING_FEE, priceCart } from '../src/cart.ts';

const randomInt = (min: number, max: number) => min + Math.floor(Math.random() * (max - min + 1));

describe('priceCart', () => {
  it('adds line items, tax and shipping', () => {
    const t = priceCart([{ sku: 'SKU-MUG', qty: 2, unitPrice: 1200 }]);
    expect(t).toEqual({ subtotal: 2400, discount: 0, shipping: SHIPPING_FEE, tax: 192, total: 2400 + 499 + 192 });
  });

  it('ships free from $50', () => {
    expect(priceCart([{ sku: 'SKU-LAMP', qty: 2, unitPrice: 3900 }]).shipping).toBe(0);
  });

  it('gives 10% off from 10 units', () => {
    const t = priceCart([{ sku: 'SKU-NOTE', qty: 10, unitPrice: 450 }]);
    expect(t.discount).toBe(450);
    expect(t.total).toBe(4500 - 450 + SHIPPING_FEE + 324);
  });

  it('rejects zero and fractional quantities', () => {
    expect(() => priceCart([{ sku: 'SKU-PEN', qty: 0, unitPrice: 600 }])).toThrow(RangeError);
    expect(() => priceCart([{ sku: 'SKU-PEN', qty: 1.5, unitPrice: 600 }])).toThrow(RangeError);
  });

  it('charges shipping on a small order', () => {
    // FLAKY (demo): unseeded random test data. qty 1-4 at $8-$20 is "small" only most of the time;
    // about 1 run in 4 the subtotal reaches the $50 free-shipping threshold and shipping is 0.
    const qty = randomInt(1, 4);
    const unitPrice = randomInt(800, 2000);
    const t = priceCart([{ sku: 'SKU-MUG', qty, unitPrice }]);
    expect(t.shipping).toBe(SHIPPING_FEE);
  });
});
