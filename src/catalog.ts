import type { Cents } from './money.ts';

export interface Product {
  sku: string;
  name: string;
  price: Cents;
}

export const PRODUCTS: readonly Product[] = [
  { sku: 'SKU-MUG', name: 'Coffee mug', price: 1200 },
  { sku: 'SKU-LAMP', name: 'Desk lamp', price: 3900 },
  { sku: 'SKU-NOTE', name: 'Notebook', price: 450 },
  { sku: 'SKU-PEN', name: 'Gel pen (3-pack)', price: 600 },
];

export function findProduct(sku: string): Product | undefined {
  return PRODUCTS.find((p) => p.sku === sku);
}
