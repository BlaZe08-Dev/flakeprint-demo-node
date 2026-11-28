import { randomUUID } from 'node:crypto';
import { findProduct } from './catalog.ts';
import { priceCart, type LineItem, type Totals } from './cart.ts';
import { release, reserve } from './inventory.ts';
import { riskScore } from './risk.ts';

/** How long reserved stock is held for an unpaid order. */
export const HOLD_MS = 15 * 60_000;

export interface Order {
  id: string;
  items: LineItem[];
  totals: Totals;
  status: 'awaiting_payment' | 'paid' | 'rejected';
  /** ISO time, whole seconds (the payment provider rejects milliseconds). */
  expiresAt: string;
}

export class ValidationError extends Error {}

export class Orders {
  private readonly byId = new Map<string, Order>();

  async create(request: Array<{ sku: string; qty: number }>): Promise<Order> {
    if (!Array.isArray(request) || request.length === 0) throw new ValidationError('order needs at least one item');
    const items: LineItem[] = request.map(({ sku, qty }) => {
      const p = findProduct(sku);
      if (!p) throw new ValidationError(`unknown sku ${sku}`);
      return { sku, qty, unitPrice: p.price };
    });
    let totals: Totals;
    try {
      totals = priceCart(items);
    } catch (e) {
      throw new ValidationError((e as Error).message);
    }
    const reserved: LineItem[] = [];
    try {
      for (const i of items) {
        reserve(i.sku, i.qty);
        reserved.push(i);
      }
    } catch (e) {
      for (const i of reserved) release(i.sku, i.qty);
      throw e;
    }
    const score = await riskScore(totals.total);
    const expires = new Date(Date.now() + HOLD_MS);
    expires.setMilliseconds(0);
    const order: Order = {
      id: randomUUID(),
      items,
      totals,
      status: score > 0.5 ? 'rejected' : 'awaiting_payment',
      expiresAt: expires.toISOString(),
    };
    if (order.status === 'rejected') for (const i of items) release(i.sku, i.qty);
    this.byId.set(order.id, order);
    return order;
  }

  get(id: string): Order | undefined {
    return this.byId.get(id);
  }

  markPaid(id: string): void {
    const o = this.byId.get(id);
    if (o) o.status = 'paid';
  }
}
