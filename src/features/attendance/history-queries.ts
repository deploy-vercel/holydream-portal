import "server-only";
import { and, asc, eq, gte, lte } from "drizzle-orm";
import { db } from "@/db/client";
import { studentAttendance, studentEnrollments, teacherAttendance } from "@/db/schema";
import type { AttendanceRecord } from "./history";

/**
 * Date-wise attendance of ONE person between two dates (inclusive), oldest first.
 * Callers must already have checked that the viewer may see this person.
 */

/** A student's records across every enrollment (so a move between sections or sessions is kept). */
export async function studentAttendanceRecords(studentId: string, from: string, to: string): Promise<AttendanceRecord[]> {
  const rows = await db
    .select({ date: studentAttendance.attendanceDate, status: studentAttendance.status, remark: studentAttendance.remark })
    .from(studentAttendance)
    .innerJoin(studentEnrollments, eq(studentEnrollments.id, studentAttendance.enrollmentId))
    .where(
      and(
        eq(studentEnrollments.studentId, studentId),
        gte(studentAttendance.attendanceDate, from),
        lte(studentAttendance.attendanceDate, to),
      ),
    )
    .orderBy(asc(studentAttendance.attendanceDate));
  return rows.map((r) => ({ ...r, checkIn: null, checkOut: null }));
}

export async function teacherAttendanceRecords(teacherId: string, from: string, to: string): Promise<AttendanceRecord[]> {
  const rows = await db
    .select({
      date: teacherAttendance.attendanceDate,
      status: teacherAttendance.status,
      remark: teacherAttendance.remark,
      checkIn: teacherAttendance.checkInTime,
      checkOut: teacherAttendance.checkOutTime,
    })
    .from(teacherAttendance)
    .where(
      and(
        eq(teacherAttendance.teacherId, teacherId),
        gte(teacherAttendance.attendanceDate, from),
        lte(teacherAttendance.attendanceDate, to),
      ),
    )
    .orderBy(asc(teacherAttendance.attendanceDate));
  return rows;
}
