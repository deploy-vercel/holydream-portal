import { daysBetween } from "@/lib/dates";

/** Pure leave arithmetic for the teacher profile. No server imports, so it is unit-testable. */

export interface LeaveSpan {
  leaveType: string;
  fromDate: string;
  toDate: string;
  status: string;
}

export interface LeaveSummary {
  pending: number;
  /** Approved leave days that fall inside the year, by leave type. */
  daysByType: Record<string, number>;
  totalApprovedDays: number;
}

/** Inclusive days of a leave that fall inside the calendar year. */
export function daysInYear(l: Pick<LeaveSpan, "fromDate" | "toDate">, year: number): number {
  const start = l.fromDate < `${year}-01-01` ? `${year}-01-01` : l.fromDate;
  const end = l.toDate > `${year}-12-31` ? `${year}-12-31` : l.toDate;
  return end < start ? 0 : daysBetween(start, end) + 1;
}

export function summariseLeave(rows: LeaveSpan[], year: number): LeaveSummary {
  const summary: LeaveSummary = { pending: 0, daysByType: {}, totalApprovedDays: 0 };
  for (const r of rows) {
    if (r.status === "pending") summary.pending++;
    if (r.status !== "approved") continue;
    const days = daysInYear(r, year);
    if (days === 0) continue;
    summary.daysByType[r.leaveType] = (summary.daysByType[r.leaveType] ?? 0) + days;
    summary.totalApprovedDays += days;
  }
  return summary;
}

export const LEAVE_TYPE_LABEL: Record<string, string> = {
  casual: "Casual",
  sick: "Sick",
  unpaid: "Unpaid",
  other: "Other",
};
