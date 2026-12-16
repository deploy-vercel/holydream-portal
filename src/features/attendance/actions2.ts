"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { AppError } from "@/lib/action-result";
import { secureAction } from "@/lib/secure-action";
import { academicEvents, teacherAttendance } from "@/db/schema";
import { createEventSchema, markTeacherAttendanceSchema, updateEventSchema } from "./schemas";
import { z } from "zod";

/* ------------------------------------------------------------------ */
/* Teacher Attendance                                                 */
/* ------------------------------------------------------------------ */

export const markTeacherAttendanceAction = secureAction("attendance.teacher_mark", {
  permission: "teacher_attendance.manage",
  rateLimitPerMinute: 20,
  schema: markTeacherAttendanceSchema,
  handler: async (input, { tx, audit, user }) => {
    for (const r of input.records) {
      await tx.insert(teacherAttendance).values({ teacherId: r.teacherId, attendanceDate: input.date, status: r.status, checkInTime: r.checkInTime ?? null, checkOutTime: r.checkOutTime ?? null, remark: r.remark ?? null, markedBy: user.id })
        .onConflictDoUpdate({ target: [teacherAttendance.teacherId, teacherAttendance.attendanceDate], set: { status: r.status, checkInTime: r.checkInTime ?? null, checkOutTime: r.checkOutTime ?? null, remark: r.remark ?? null, markedBy: user.id } });
    }
    await audit({ action: "teacher_attendance.mark", module: "attendance", recordType: "teacher_attendance", summary: `Marked teacher attendance for ${input.date}`, newData: { date: input.date, count: input.records.length } });
    revalidatePath("/admin/teacher-attendance");
    return { count: input.records.length };
  },
});

/* ------------------------------------------------------------------ */
/* Academic Events                                                    */
/* ------------------------------------------------------------------ */

export const createEventAction = secureAction("attendance.event_create", {
  permission: "academic.sessions.manage",
  rateLimitPerMinute: 20,
  schema: createEventSchema,
  handler: async (input, { tx, audit }) => {
    const [row] = await tx.insert(academicEvents).values(input).returning();
    await audit({ action: "event.create", module: "attendance", recordType: "academic_event", recordId: row.id, summary: `Created event: ${row.title}` });
    revalidatePath("/admin/events");
    return row;
  },
});

export const updateEventAction = secureAction("attendance.event_update", {
  permission: "academic.sessions.manage",
  rateLimitPerMinute: 20,
  schema: updateEventSchema,
  handler: async (input, { tx, audit }) => {
    const { id, ...data } = input;
    const [row] = await tx.update(academicEvents).set(data).where(eq(academicEvents.id, id)).returning();
    if (!row) throw new AppError("NOT_FOUND", "Event not found.");
    await audit({ action: "event.update", module: "attendance", recordType: "academic_event", recordId: id, summary: `Updated event: ${row.title}` });
    revalidatePath("/admin/events");
    return row;
  },
});

const deleteEventSchema = z.object({ id: z.uuid() });

export const deleteEventAction = secureAction("attendance.event_delete", {
  permission: "academic.sessions.manage",
  rateLimitPerMinute: 10,
  schema: deleteEventSchema,
  handler: async (input, { tx, audit }) => {
    const [row] = await tx.select({ title: academicEvents.title }).from(academicEvents).where(eq(academicEvents.id, input.id)).limit(1);
    if (!row) throw new AppError("NOT_FOUND", "Event not found.");
    await tx.delete(academicEvents).where(eq(academicEvents.id, input.id));
    await audit({ action: "event.delete", module: "attendance", recordType: "academic_event", recordId: input.id, summary: `Deleted event: ${row.title}` });
    revalidatePath("/admin/events");
    return { id: input.id };
  },
});
