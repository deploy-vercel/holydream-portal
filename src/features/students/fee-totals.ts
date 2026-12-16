import { toCents } from "@/features/fees/money";

/** Pure fee arithmetic for the student profile. No server imports, so it is unit-testable. */

export interface FeeItem {
  netAmount: string | null;
  paidAmount: string;
  dueDate: string | null;
  status: string;
}

export interface FeeTotals {
  billedCents: number;
  paidCents: number;
  dueCents: number;
  overdueCents: number;
  overdueCount: number;
  openCount: number;
}

/** Totals in whole cents, never floats. Overdue = still unpaid and past its due date. */
export function feeTotals(rows: FeeItem[], today: string): FeeTotals {
  const t: FeeTotals = { billedCents: 0, paidCents: 0, dueCents: 0, overdueCents: 0, overdueCount: 0, openCount: 0 };
  for (const r of rows) {
    if (r.status === "cancelled") continue;
    const net = toCents(r.netAmount);
    const paid = toCents(r.paidAmount);
    const left = Math.max(net - paid, 0);
    t.billedCents += net;
    t.paidCents += paid;
    t.dueCents += left;
    if (left > 0) {
      t.openCount++;
      if (r.dueDate && r.dueDate < today) {
        t.overdueCents += left;
        t.overdueCount++;
      }
    }
  }
  return t;
}

/** Share of the billed amount already paid, 0-100; null when nothing was billed. */
export function paidShare(t: FeeTotals): number | null {
  return t.billedCents > 0 ? Math.round((t.paidCents / t.billedCents) * 100) : null;
}
