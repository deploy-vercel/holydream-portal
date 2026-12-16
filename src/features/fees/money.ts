/**
 * Money arithmetic in whole cents. Amounts travel as decimal strings ("1500.50");
 * adding them as floats drifts (0.1 + 0.2), so sums are done on integers.
 */

/** "1500.5" -> 150050. Blank, malformed or negative input is 0. */
export function toCents(value: string | number | null | undefined): number {
  const n = Number(value ?? 0);
  if (!Number.isFinite(n) || n < 0) return 0;
  return Math.round(n * 100);
}

/** 150050 -> "1500.50". */
export function fromCents(cents: number): string {
  return (Math.round(cents) / 100).toFixed(2);
}

/** What is still unpaid on a fee item, in cents (never negative). */
export function remainingCents(net: string | null, paid: string): number {
  return Math.max(toCents(net) - toCents(paid), 0);
}

/** An amount typed by a person, clamped to what is still owed. */
export function clampToRemaining(typed: string, remaining: number): number {
  return Math.min(toCents(typed), remaining);
}
