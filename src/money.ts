/** All money is integer cents. */
export type Cents = number;

export function toCents(dollars: number): Cents {
  return Math.round(dollars * 100);
}

/** 1234 -> "$12.34". Bug (kept on purpose for the demo): negatives come out as "$-5.00". */
export function formatMoney(cents: Cents): string {
  return `$${(cents / 100).toFixed(2)}`;
}
