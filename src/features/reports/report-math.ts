import { fromCents, toCents } from "@/features/fees/money";

/** Pure helpers for the reports page. No database or React imports, so they are unit-tested directly. */

/** Share of recorded days a student was in school (present or late), or null when nothing is recorded. */
export function attendancePercent(r: { present: number; late: number; total: number }): number | null {
  return r.total === 0 ? null : Math.round(((r.present + r.late) / r.total) * 100);
}

/** Totals of the completed payments in a list, per method, in cents so the sums never drift. Biggest first. */
export function collectedByMethod(rows: { status: string; methodName: string; amount: string }[]): { method: string; total: string; count: number }[] {
  const map = new Map<string, { cents: number; count: number }>();
  for (const r of rows) {
    if (r.status !== "completed") continue;
    const e = map.get(r.methodName) ?? { cents: 0, count: 0 };
    e.cents += toCents(r.amount);
    e.count += 1;
    map.set(r.methodName, e);
  }
  return [...map.entries()]
    .map(([method, e]) => ({ method, total: fromCents(e.cents), count: e.count }))
    .sort((a, b) => Number(b.total) - Number(a.total));
}

/** Total of the completed payments, as a decimal string. Voided payments are excluded. */
export function completedTotal(rows: { status: string; amount: string }[]): string {
  return fromCents(rows.filter((r) => r.status === "completed").reduce((sum, r) => sum + toCents(r.amount), 0));
}

/** Class average attendance over the rows that have any recorded days, or null when none do. */
export function averageAttendance(rows: { present: number; late: number; total: number }[]): number | null {
  const recorded = rows.filter((r) => r.total > 0);
  if (recorded.length === 0) return null;
  const present = recorded.reduce((s, r) => s + r.present + r.late, 0);
  const total = recorded.reduce((s, r) => s + r.total, 0);
  return Math.round((present / total) * 100);
}
