import type { Cents } from './money.ts';

export interface LineItem {
  sku: string;
  qty: number;
  unitPrice: Cents;
}

export interface Totals {
  subtotal: Cents;
  discount: Cents;
  shipping: Cents;
  tax: Cents;
  total: Cents;
}

export const FREE_SHIPPING_FROM: Cents = 5000;
export const SHIPPING_FEE: Cents = 499;
export const BULK_QTY = 10;
export const BULK_DISCOUNT_RATE = 0.1;
export const TAX_RATE = 0.08;

export function priceCart(items: readonly LineItem[]): Totals {
  for (const i of items) {
    if (!Number.isInteger(i.qty) || i.qty < 1) throw new RangeError(`invalid quantity for ${i.sku}: ${i.qty}`);
  }
  const subtotal = items.reduce((s, i) => s + i.qty * i.unitPrice, 0);
  const units = items.reduce((s, i) => s + i.qty, 0);
  const discount = units >= BULK_QTY ? Math.round(subtotal * BULK_DISCOUNT_RATE) : 0;
  const shipping = subtotal - discount >= FREE_SHIPPING_FROM || items.length === 0 ? 0 : SHIPPING_FEE;
  const tax = Math.round((subtotal - discount) * TAX_RATE);
  return { subtotal, discount, shipping, tax, total: subtotal - discount + shipping + tax };
}
