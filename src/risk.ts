import type { Cents } from './money.ts';

/** A local fake of a fraud-scoring service: takes ~300 ms, like the real one. */
export async function riskScore(total: Cents): Promise<number> {
  await new Promise((r) => setTimeout(r, 300));
  return total > 200_000 ? 0.9 : 0.1;
}
