import { describe, expect, it } from 'vitest';
import { formatMoney, toCents } from '../src/money.ts';

describe('money', () => {
  it('converts dollars to cents without float drift', () => {
    expect(toCents(19.99)).toBe(1999);
    expect(toCents(0.1 + 0.2)).toBe(30);
  });

  it('formats cents as dollars', () => {
    expect(formatMoney(1234)).toBe('$12.34');
    expect(formatMoney(5)).toBe('$0.05');
  });

  // BROKEN (demo): fails on every run. A real bug in formatMoney, not flakiness: it prints "$-5.00".
  it('formats refunds with the minus sign first', () => {
    expect(formatMoney(-500)).toBe('-$5.00');
  });
});
