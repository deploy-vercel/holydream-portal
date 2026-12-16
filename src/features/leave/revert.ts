import "server-only";
import { eq, inArray } from "drizzle-orm";
import type { Tx } from "@/db/client";
import { attendanceCorrections, leaveRequests, studentAttendance, teacherAttendance } from "@/db/schema";

export interface RevertResult {
  restored: number;
  removed: number;
}

/**
 * Undoes what applyLeaveToAttendance wrote: rows it created are removed, rows it
 * converted from "absent" go back to "absent". A row a teacher marked by hand
 * afterwards no longer carries the link, so it is left exactly as it is.
 */
export async function revertLeaveAttendance(tx: Tx, leaveId: string, actorId: string | null, reason: string): Promise<RevertResult> {
  let restored = 0;
  let removed = 0;

  const studentRows = await tx
    .select({ id: studentAttendance.id, before: studentAttendance.statusBeforeLeave })
    .from(studentAttendance)
    .where(eq(studentAttendance.leaveRequestId, leaveId));

  if (studentRows.length) {
    const corrected = new Set(
      (
        await tx
          .select({ id: attendanceCorrections.attendanceId })
          .from(attendanceCorrections)
          .where(inArray(attendanceCorrections.attendanceId, studentRows.map((r) => r.id)))
      ).map((r) => r.id),
    );
    for (const row of studentRows) {
      if (row.before) {
        await tx.update(studentAttendance).set({ status: row.before, statusBeforeLeave: null, leaveRequestId: null, remark: null }).where(eq(studentAttendance.id, row.id));
        await tx.insert(attendanceCorrections).values({ attendanceId: row.id, oldStatus: "leave", newStatus: row.before, reason, correctedBy: actorId });
        restored++;
      } else if (corrected.has(row.id)) {
        // The history of a row that was corrected must survive (it is referenced), so only detach it.
        await tx.update(studentAttendance).set({ leaveRequestId: null }).where(eq(studentAttendance.id, row.id));
      } else {
        await tx.delete(studentAttendance).where(eq(studentAttendance.id, row.id));
        removed++;
      }
    }
  }

  const teacherRows = await tx
    .select({ id: teacherAttendance.id, before: teacherAttendance.statusBeforeLeave })
    .from(teacherAttendance)
    .where(eq(teacherAttendance.leaveRequestId, leaveId));
  for (const row of teacherRows) {
    if (row.before) {
      await tx.update(teacherAttendance).set({ status: row.before, statusBeforeLeave: null, leaveRequestId: null, remark: null }).where(eq(teacherAttendance.id, row.id));
      restored++;
    } else {
      await tx.delete(teacherAttendance).where(eq(teacherAttendance.id, row.id));
      removed++;
    }
  }

  await tx.update(leaveRequests).set({ attendanceSyncedTo: null }).where(eq(leaveRequests.id, leaveId));
  return { restored, removed };
}
