import "server-only";
import { and, eq, inArray } from "drizzle-orm";
import type { DbOrTx } from "@/db/client";
import { teacherAttendance } from "@/db/schema";
import { attendanceAction } from "./rules";
import type { LeaveRow, SyncResult } from "./sync";

/** Staff side of the leave sync: same rules as students, without correction rows (staff have none). */
export async function applyToTeacher(tx: DbOrTx, leave: LeaveRow, days: string[], remark: string): Promise<SyncResult> {
  if (!leave.teacherId) return { created: 0, converted: 0 };
  const existing = await tx
    .select({ id: teacherAttendance.id, date: teacherAttendance.attendanceDate, status: teacherAttendance.status })
    .from(teacherAttendance)
    .where(and(eq(teacherAttendance.teacherId, leave.teacherId), inArray(teacherAttendance.attendanceDate, days)));
  const byDate = new Map(existing.map((e) => [e.date, e]));

  const insert: (typeof teacherAttendance.$inferInsert)[] = [];
  const convert: string[] = [];
  for (const day of days) {
    const row = byDate.get(day);
    const action = attendanceAction(row?.status ?? null);
    if (action === "insert") {
      insert.push({ teacherId: leave.teacherId, attendanceDate: day, status: "leave", remark, markedBy: null, leaveRequestId: leave.id });
    } else if (action === "convert" && row) {
      convert.push(row.id);
    }
  }

  if (insert.length) await tx.insert(teacherAttendance).values(insert).onConflictDoNothing();
  if (convert.length) {
    await tx
      .update(teacherAttendance)
      .set({ status: "leave", statusBeforeLeave: "absent", leaveRequestId: leave.id, checkInTime: null, checkOutTime: null, remark })
      .where(inArray(teacherAttendance.id, convert));
  }
  return { created: insert.length, converted: convert.length };
}
