import { and, eq, gte, lte } from "drizzle-orm";
import type { Tx } from "../src/db/client";
import { academicSessions, leaveRequests, sections, studentAttendance, studentEnrollments } from "../src/db/schema";
import { loadCalendar } from "../src/features/leave/calendar";
import { revertLeaveAttendance } from "../src/features/leave/revert";
import { schoolDaysBetween } from "../src/features/leave/rules";
import { applyLeaveToAttendance } from "../src/features/leave/sync";
import { addDays } from "../src/lib/dates";
import { check } from "./_p2-helpers";

export interface StudentCase {
  studentId: string;
  enrollmentId: string;
  from: string;
  to: string;
  leaveId: string;
}

/** Student leave -> attendance: approval, "present is never overwritten", catch-up, idempotency, revoke. */
export async function studentLeaveTest(tx: Tx, today: string, adminId: string): Promise<StudentCase> {
  const [enrol] = await tx
    .select({ id: studentEnrollments.id, studentId: studentEnrollments.studentId })
    .from(studentEnrollments)
    .innerJoin(sections, eq(sections.id, studentEnrollments.sectionId))
    .innerJoin(academicSessions, eq(academicSessions.id, sections.sessionId))
    .where(and(eq(studentEnrollments.status, "active"), eq(academicSessions.isCurrent, true)))
    .limit(1);
  if (!enrol) throw new Error("No active enrolment in the current session: run db:seed-demo first.");

  const from = addDays(today, -9);
  const to = addDays(today, 5);
  const days = schoolDaysBetween(from, to, await loadCalendar(tx, from, to));
  const past = days.filter((d) => d <= today);
  check("the window has school days in the past and in the future", past.length >= 3 && days.length > past.length);

  // Known starting point: first day present, second day absent, the rest not marked.
  const range = and(eq(studentAttendance.enrollmentId, enrol.id), gte(studentAttendance.attendanceDate, from), lte(studentAttendance.attendanceDate, to));
  await tx.delete(studentAttendance).where(range);
  await tx.insert(studentAttendance).values([
    { enrollmentId: enrol.id, attendanceDate: past[0], status: "present" },
    { enrollmentId: enrol.id, attendanceDate: past[1], status: "absent" },
  ]);

  const [leave] = await tx
    .insert(leaveRequests)
    .values({ studentId: enrol.studentId, enrollmentId: enrol.id, requestedBy: adminId, leaveType: "sick", fromDate: from, toDate: to, reason: "live test", status: "approved", decidedBy: adminId, decidedAt: new Date(), schoolDays: days.length })
    .returning();

  const read = async () =>
    new Map((await tx.select({ d: studentAttendance.attendanceDate, s: studentAttendance.status, l: studentAttendance.leaveRequestId }).from(studentAttendance).where(range)).map((r) => [r.d, r]));

  const first = await applyLeaveToAttendance(tx, leave, today, adminId);
  let rows = await read();
  check("approval marks every past school day as leave except the day the student came in", past.slice(1).every((d) => rows.get(d)?.s === "leave"));
  check("a day already marked PRESENT is never overwritten", rows.get(past[0])?.s === "present" && rows.get(past[0])?.l === null);
  check("a day marked ABSENT becomes leave", rows.get(past[1])?.s === "leave");
  check("rows written by the leave point back at it", past.slice(1).every((d) => rows.get(d)?.l === leave.id));
  check("future days are not marked yet", days.filter((d) => d > today).every((d) => !rows.has(d)));
  check("counts: one converted, the rest created", first.converted === 1 && first.created === past.length - 2, JSON.stringify(first));

  const [synced] = await tx.select({ s: leaveRequests.attendanceSyncedTo }).from(leaveRequests).where(eq(leaveRequests.id, leave.id));
  check("the sync watermark moved to today", synced.s === today);
  const again = await applyLeaveToAttendance(tx, { ...leave, attendanceSyncedTo: synced.s }, today, adminId);
  check("running the sync again changes nothing (idempotent)", again.created === 0 && again.converted === 0);

  // Time passes: three days later the new days must be filled in.
  const later = addDays(today, 3);
  const [fresh] = await tx.select().from(leaveRequests).where(eq(leaveRequests.id, leave.id));
  const catchUp = await applyLeaveToAttendance(tx, fresh, later, adminId);
  rows = await read();
  const arrived = days.filter((d) => d > today && d <= later);
  check("later days are filled in as they arrive", arrived.length > 0 && arrived.every((d) => rows.get(d)?.s === "leave") && catchUp.created === arrived.length);

  const undone = await revertLeaveAttendance(tx, leave.id, adminId, "live test revoke");
  rows = await read();
  check("revoking restores the absent day", rows.get(past[1])?.s === "absent" && rows.get(past[1])?.l === null);
  check("revoking removes the rows the leave created and keeps the present day", rows.get(past[0])?.s === "present" && rows.size === 2 && [...rows.values()].every((r) => r.l === null));
  check("revert counts", undone.restored === 1 && undone.removed === past.length - 2 + arrived.length, JSON.stringify(undone));

  return { studentId: enrol.studentId, enrollmentId: enrol.id, from, to, leaveId: leave.id };
}
