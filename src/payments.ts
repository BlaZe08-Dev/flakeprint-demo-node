import { randomUUID } from 'node:crypto';
import type { Cents } from './money.ts';

export type PaymentStatus = 'pending' | 'captured' | 'declined';

export interface Payment {
  id: string;
  orderId: string;
  amount: Cents;
  status: PaymentStatus;
}

/** A local fake of a card gateway: answers after 20–60 ms, like a real one over the network. */
export class FakeGateway {
  async capture(amount: Cents): Promise<'ok' | 'declined'> {
    await new Promise((r) => setTimeout(r, 20 + Math.random() * 40));
    return amount > 0 && amount <= 1_000_000 ? 'ok' : 'declined';
  }
}

export class Payments {
  private readonly byId = new Map<string, Payment>();
  private readonly gateway: FakeGateway;
  constructor(gateway = new FakeGateway()) {
    this.gateway = gateway;
  }

  /** Starts a capture and returns at once with a pending payment; `done` settles when the gateway answers. */
  start(orderId: string, amount: Cents): { payment: Payment; done: Promise<Payment> } {
    const payment: Payment = { id: randomUUID(), orderId, amount, status: 'pending' };
    this.byId.set(payment.id, payment);
    const done = this.gateway.capture(amount).then((r) => {
      payment.status = r === 'ok' ? 'captured' : 'declined';
      return payment;
    });
    return { payment, done };
  }

  get(id: string): Payment | undefined {
    return this.byId.get(id);
  }
}
