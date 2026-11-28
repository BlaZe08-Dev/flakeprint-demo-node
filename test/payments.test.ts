import { describe, expect, it } from 'vitest';
import { Payments } from '../src/payments.ts';

describe('payments', () => {
  it('starts a capture as pending', () => {
    const { payment } = new Payments().start('order-1', 2500);
    expect(payment.status).toBe('pending');
  });

  it('captures a normal amount', async () => {
    const { done } = new Payments().start('order-2', 2500);
    expect((await done).status).toBe('captured');
  });

  it('declines an amount over the limit', async () => {
    const { done } = new Payments().start('order-3', 5_000_000);
    expect((await done).status).toBe('declined');
  });

  it('marks the payment captured shortly after it starts', async () => {
    const payments = new Payments();
    const { payment } = payments.start('order-4', 2500);
    // FLAKY (demo): fixed sleep racing async work. The gateway answers in 20-60 ms; waiting a fixed
    // 50 ms is usually enough, but about 1 run in 4 the answer arrives later and this fails.
    await new Promise((r) => setTimeout(r, 50));
    expect(payments.get(payment.id)?.status).toBe('captured');
  });
});
