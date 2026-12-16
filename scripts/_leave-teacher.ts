import { and, eq, inArray } from "drizzle-orm";
import type { Tx } from "../src/db/client";
import { leaveRequests, teacherAttendance, teachers } from "../src/db/schema";
import { loadCalendar } from "../src/features/leave/calendar";
import { findOverlap } from "../src/features/leave/overlap";
import { revertLeaveAttendance } from "../src/features/leave/revert";
import { schoolDaysBetween } from "../src/features/leave/rules";
import { applyLeaveToAttendance } from "../src/features/leave/sync";
import { addDays } from "../src/lib/dates";
import { check } from "./_p2-helpers";
import type { StudentCase } from "./_leave-student";

/** Teacher leave -> staff attendance, plus the overlap rule and the database's own constraint. */
export async function teacherAndRulesTest(tx: Tx, today: string, adminId: string, student: StudentCase) {
  const [teacher] = await tx.select({ id: teachers.id }).from(teachers).limit(1);
  if (teacher) {
    const from = addDays(today, -4);
    const days = schoolDaysBetween(from, today, await loadCalendar(tx, from, today));
    const mine = and(eq(teacherAttendance.teacherId, teacher.id), inArray(teacherAttendance.attendanceDate, days));
    await tx.delete(teacherAttendance).where(mine);
    await tx.insert(teacherAttendance).values({ teacherId: teacher.id, attendanceDate: days[0], status: "absent" });

    const [leave] = await tx
      .insert(leaveRequests)
      .values({ teacherId: teacher.id, requestedBy: adminId, leaveType: "casual", fromDate: from, toDate: today, reason: "live test", status: "approved", decidedBy: adminId, decidedAt: new Date(), schoolDays: days.length })
      .returning();
    await applyLeaveToAttendance(tx, leave, today, adminId);
    const rows = await tx.select({ s: teacherAttendance.status }).from(teacherAttendance).where(mine);
    check("a teacher's approved leave shows as leave in staff attendance on every school day", rows.length === days.length && rows.every((r) => r.s === "leave"));

    await revertLeaveAttendance(tx, leave.id, adminId, "live test revoke");
    const after = await tx.select({ s: teacherAttendance.status }).from(teacherAttendance).where(mine);
    check("revoking restores the absence and removes the rest", after.length === 1 && after[0].s === "absent");
  }

  // The student leave of the previous step was reverted but is still a pending/approved request row: it still blocks overlaps.
  const clash = await findOverlap(tx, { studentId: student.studentId }, addDays(student.from, 2), addDays(student.from, 3));
  check("an overlapping request is detected", clash?.id === student.leaveId);
  const clear = await findOverlap(tx, { studentId: student.studentId }, addDays(student.to, 10), addDays(student.to, 11));
  check("a request on other dates does not clash", clear === null);

  let refused = false;
  try {
    await tx.transaction(async (inner) => {
      await inner.insert(leaveRequests).values({ leaveType: "casual", fromDate: today, toDate: today, reason: "belongs to nobody" });
    });
  } catch {
    refused = true;
  }
  check("the database refuses a leave request that belongs to nobody", refused);
}
