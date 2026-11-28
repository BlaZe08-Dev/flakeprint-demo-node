import { describe, expect, it } from 'vitest';
import { available, isInStock, OutOfStockError, release, reserve } from '../src/inventory.ts';

describe('inventory', () => {
  it('reserves and releases stock', () => {
    const before = available('SKU-NOTE');
    reserve('SKU-NOTE', 3);
    expect(available('SKU-NOTE')).toBe(before - 3);
    release('SKU-NOTE', 3);
    expect(available('SKU-NOTE')).toBe(before);
  });

  it('refuses to oversell', () => {
    expect(() => reserve('SKU-PEN', 10_000)).toThrow(OutOfStockError);
  });

  it('reports unknown SKUs as out of stock', () => {
    expect(isInStock('SKU-NOPE')).toBe(false);
  });
});

describe('desk lamp (2 in stock)', () => {
  it('reserves a lamp for the first customer', () => {
    reserve('SKU-LAMP', 1);
  });

  it('reserves a lamp for the second customer', () => {
    reserve('SKU-LAMP', 1);
  });

  it('shows the lamp as in stock', () => {
    // FLAKY (demo): shared mutable module state + test order. Stock lives in a module-level Map that
    // the two tests above change. Tests run in random order; when both reservations run first
    // (1 order in 3) the lamp is sold out and this fails.
    expect(isInStock('SKU-LAMP')).toBe(true);
  });
});
