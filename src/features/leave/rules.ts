import { addDays, daysBetween, isoWeekday } from "@/lib/dates";
import type { LeaveType } from "./schemas";

/**
 * Pure leave rules: no database, no server-only imports, so the browser form and
 * the Server Actions run the very same arithmetic and a unit test can cover it.
 */

/** How far back a request may start (sick leave is often filed afterwards). */
export const LEAVE_MAX_BACKDATE_DAYS = 30;
export const LEAVE_MAX_AHEAD_DAYS = 180;
export const LEAVE_MAX_SPAN_DAYS = 90;

/** Written into the attendance remark of rows created by an approved leave. */
export const LEAVE_REMARK_PREFIX = "Approved leave";

export interface SchoolCalendar {
  /** ISO weekdays that are holidays (1 Monday ... 7 Sunday). */
  weeklyHolidays: readonly number[];
  /** Dates the school is closed (holidays and closures from the academic calendar). */
  closedDates: ReadonlySet<string>;
}

export function isSchoolDay(date: string, cal: SchoolCalendar): boolean {
  return !cal.weeklyHolidays.includes(isoWeekday(date)) && !cal.closedDates.has(date);
}

/** Every school day from `from` to `to`, inclusive. Bounded, so a bad range can never loop for long. */
export function schoolDaysBetween(from: string, to: string, cal: SchoolCalendar): string[] {
  const total = daysBetween(from, to) + 1;
  if (total <= 0) return [];
  const out: string[] = [];
  for (let i = 0; i < Math.min(total, 400); i++) {
    const day = addDays(from, i);
    if (isSchoolDay(day, cal)) out.push(day);
  }
  return out;
}

/** Turns closure events into the set of closed dates that fall inside [from, to]. */
export function expandClosedDates(events: { startDate: string; endDate: string }[], from: string, to: string): Set<string> {
  const out = new Set<string>();
  for (const e of events) {
    const start = e.startDate < from ? from : e.startDate;
    const end = e.endDate > to ? to : e.endDate;
    const total = daysBetween(start, end) + 1;
    for (let i = 0; i < Math.min(Math.max(total, 0), 400); i++) out.add(addDays(start, i));
  }
  return out;
}

/** A message when the dates are outside what the school accepts, otherwise null. */
export function checkLeaveWindow(from: string, to: string, today: string): string | null {
  if (to < from) return "The last day cannot be before the first day.";
  if (from < addDays(today, -LEAVE_MAX_BACKDATE_DAYS)) {
    return `Leave can start at most ${LEAVE_MAX_BACKDATE_DAYS} days in the past.`;
  }
  if (to > addDays(today, LEAVE_MAX_AHEAD_DAYS)) {
    return `Leave can be requested at most ${LEAVE_MAX_AHEAD_DAYS} days ahead.`;
  }
  if (daysBetween(from, to) + 1 > LEAVE_MAX_SPAN_DAYS) {
    return `One request can cover at most ${LEAVE_MAX_SPAN_DAYS} days. Split a longer absence into two requests.`;
  }
  return null;
}

export function rangesOverlap(aFrom: string, aTo: string, bFrom: string, bTo: string): boolean {
  return aFrom <= bTo && bFrom <= aTo;
}

/**
 * What approved leave does to a day's attendance row:
 *  - no row yet    -> insert a "leave" row
 *  - marked absent -> turn it into leave (the person had a reason)
 *  - anything else -> leave it alone: present/late/half-day means they did come in,
 *                     and a row already showing leave needs nothing.
 */
export function attendanceAction(existing: string | null): "insert" | "convert" | "skip" {
  if (existing === null) return "insert";
  if (existing === "absent") return "convert";
  return "skip";
}

export interface DecideActor {
  userId: string;
  teacherId: string | null;
  /** Holds leave.approve: decides for teachers and for every student. */
  approveAll: boolean;
  /** Holds leave.approve_students: decides only for students of a section they are class teacher of. */
  approveStudents: boolean;
}

/**
 * Who may approve, reject or revoke a request.
 *  - never your own request, whatever your role;
 *  - leave.approve (Admin): any request;
 *  - leave.approve_students: a student's request, and only when you are the class teacher of their section.
 */
export function mayDecide(
  actor: DecideActor,
  leave: { requestedBy: string | null; kind: "student" | "teacher"; classTeacherId: string | null },
): boolean {
  if (leave.requestedBy && leave.requestedBy === actor.userId) return false;
  if (actor.approveAll) return true;
  if (actor.approveStudents && leave.kind === "student" && actor.teacherId && leave.classTeacherId === actor.teacherId) return true;
  return false;
}

/**
 * How a request is described to people. A cancelled request is "revoked" when someone
 * other than the requester ended it (an approver taking back an approval), and
 * "cancelled" when the requester withdrew it themselves. Withdrawing records the
 * requester as `decidedBy`, so the comparison needs no knowledge of who is looking.
 */
export function displayStatus(status: string, decidedBy: string | null, requestedBy: string | null): string {
  if (status !== "cancelled") return status;
  return decidedBy && decidedBy !== requestedBy ? "revoked" : "cancelled";
}

export const LEAVE_TYPE_TEXT: Record<LeaveType, { label: string; studentLabel: string; hint: string }> = {
  casual: { label: "Casual", studentLabel: "Personal / family", hint: "Personal or family matters" },
  sick: { label: "Sick", studentLabel: "Sick", hint: "Illness or a medical visit" },
  unpaid: { label: "Unpaid", studentLabel: "Unpaid", hint: "Leave without pay" },
  other: { label: "Other", studentLabel: "Other", hint: "Anything else" },
};

export function leaveTypeLabel(type: string, kind: "student" | "teacher"): string {
  const t = LEAVE_TYPE_TEXT[type as LeaveType];
  if (!t) return type;
  return kind === "student" ? t.studentLabel : t.label;
}
