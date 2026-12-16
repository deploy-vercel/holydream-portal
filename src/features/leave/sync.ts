import "server-only";
import { and, desc, eq, inArray } from "drizzle-orm";
import type { DbOrTx, Tx } from "@/db/client";
import { attendanceCorrections, leaveRequests, studentAttendance, studentEnrollments } from "@/db/schema";
import { addDays } from "@/lib/dates";
import { loadCalendar } from "./calendar";
import { LEAVE_REMARK_PREFIX, attendanceAction, leaveTypeLabel, schoolDaysBetween } from "./rules";
import { applyToTeacher } from "./sync-teacher";

/**
 * Keeps attendance in step with approved leave.
 *
 *  - Approving leave writes "leave" for every school day up to today at once.
 *  - Later days are filled in as they arrive (catchUpApprovedLeave, in catch-up.ts).
 *  - Every row written here points at the leave request, so revoking it can undo
 *    exactly these rows and nothing a teacher entered by hand.
 *
 * What it will and will not touch is decided by `attendanceAction` (rules.ts):
 * a day marked present/late/half-day is never overwritten, a day marked absent
 * becomes leave (with a correction record), and a missing day is created.
 */

export type LeaveRow = typeof leaveRequests.$inferSelect;

export interface SyncResult {
  created: number;
  converted: number;
}

const none: SyncResult = { created: 0, converted: 0 };

function remarkFor(leave: LeaveRow): string {
  return `${LEAVE_REMARK_PREFIX}: ${leaveTypeLabel(leave.leaveType, leave.studentId ? "student" : "teacher")}`;
}

/** The enrolment to mark. A student has at most one active enrolment (the current session's). */
async function activeEnrollmentId(tx: DbOrTx, leave: LeaveRow): Promise<string | null> {
  if (!leave.studentId) return null;
  const [row] = await tx
    .select({ id: studentEnrollments.id })
    .from(studentEnrollments)
    .where(and(eq(studentEnrollments.studentId, leave.studentId), eq(studentEnrollments.status, "active")))
    .orderBy(desc(studentEnrollments.enrolledOn))
    .limit(1);
  return row?.id ?? leave.enrollmentId;
}

async function applyToStudent(tx: DbOrTx, leave: LeaveRow, days: string[], actorId: string | null): Promise<SyncResult> {
  const enrollmentId = await activeEnrollmentId(tx, leave);
  if (!enrollmentId) return none;

  const existing = await tx
    .select({ id: studentAttendance.id, date: studentAttendance.attendanceDate, status: studentAttendance.status })
    .from(studentAttendance)
    .where(and(eq(studentAttendance.enrollmentId, enrollmentId), inArray(studentAttendance.attendanceDate, days)));
  const byDate = new Map(existing.map((e) => [e.date, e]));
  const remark = remarkFor(leave);

  const insert: (typeof studentAttendance.$inferInsert)[] = [];
  const convert: string[] = [];
  for (const day of days) {
    const row = byDate.get(day);
    const action = attendanceAction(row?.status ?? null);
    if (action === "insert") {
      // markedBy stays null: the system wrote it, so a teacher can tell it was not marked by hand.
      insert.push({ enrollmentId, attendanceDate: day, status: "leave", remark, markedBy: null, leaveRequestId: leave.id });
    } else if (action === "convert" && row) {
      convert.push(row.id);
    }
  }

  if (insert.length) await tx.insert(studentAttendance).values(insert).onConflictDoNothing();
  if (convert.length) {
    await tx
      .update(studentAttendance)
      .set({ status: "leave", statusBeforeLeave: "absent", leaveRequestId: leave.id, remark })
      .where(inArray(studentAttendance.id, convert));
    await tx.insert(attendanceCorrections).values(
      convert.map((attendanceId) => ({
        attendanceId,
        oldStatus: "absent",
        newStatus: "leave",
        reason: `Approved leave ${leave.fromDate} to ${leave.toDate}`,
        correctedBy: actorId,
      })),
    );
  }
  return { created: insert.length, converted: convert.length };
}

/**
 * Writes the leave into attendance for every school day not yet synced, up to
 * today. Idempotent: running it twice changes nothing the second time.
 */
export async function applyLeaveToAttendance(tx: Tx, leave: LeaveRow, today: string, actorId: string | null): Promise<SyncResult> {
  if (leave.status !== "approved") return none;
  const upTo = leave.toDate < today ? leave.toDate : today;
  const start = leave.attendanceSyncedTo ? addDays(leave.attendanceSyncedTo, 1) : leave.fromDate;
  if (start > upTo) return none;

  const calendar = await loadCalendar(tx, start, upTo);
  const days = schoolDaysBetween(start, upTo, calendar);
  let result = none;
  if (days.length > 0) {
    result = leave.studentId ? await applyToStudent(tx, leave, days, actorId) : await applyToTeacher(tx, leave, days, remarkFor(leave));
  }
  await tx.update(leaveRequests).set({ attendanceSyncedTo: upTo }).where(eq(leaveRequests.id, leave.id));
  return result;
}
