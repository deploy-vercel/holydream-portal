import "server-only";
import { and, asc, eq, gte, isNull, lte, sql } from "drizzle-orm";
import { db } from "@/db/client";
import {
  academicSessions,
  classes,
  sections,
  studentAttendance,
  studentEnrollments,
  students,
  teachers,
} from "@/db/schema";
import type { AttendanceDay, SectionInfo, SectionStudentRow } from "./section-types";

export async function getSectionInfo(sectionId: string): Promise<SectionInfo | null> {
  const [row] = await db
    .select({
      id: sections.id,
      name: sections.name,
      capacity: sections.capacity,
      room: sections.room,
      classId: classes.id,
      className: classes.name,
      levelOrder: classes.levelOrder,
      sessionId: academicSessions.id,
      sessionName: academicSessions.name,
      classTeacherId: sections.classTeacherId,
      classTeacherName: teachers.fullName,
      classTeacherPhotoId: teachers.photoFileId,
      classTeacherPhone: teachers.phone,
    })
    .from(sections)
    .innerJoin(classes, eq(classes.id, sections.classId))
    .innerJoin(academicSessions, eq(academicSessions.id, sections.sessionId))
    .leftJoin(teachers, eq(teachers.id, sections.classTeacherId))
    .where(eq(sections.id, sectionId))
    .limit(1);
  return row ?? null;
}

const countWhere = (status: string) =>
  sql<number>`(count(*) filter (where ${studentAttendance.status} = ${status}))::int`;

/** Active students of a section with today's status and attendance totals up to today. */
export async function sectionStudentRows(sectionId: string, today: string): Promise<SectionStudentRow[]> {
  return db
    .select({
      enrollmentId: studentEnrollments.id,
      studentId: students.id,
      fullName: students.fullName,
      studentCode: students.studentCode,
      gender: students.gender,
      photoFileId: students.photoFileId,
      rollNo: studentEnrollments.rollNo,
      todayStatus: sql<string | null>`max(case when ${studentAttendance.attendanceDate} = ${today} then ${studentAttendance.status} end)`,
      present: countWhere("present"),
      absent: countWhere("absent"),
      late: countWhere("late"),
      leave: countWhere("leave"),
    })
    .from(studentEnrollments)
    .innerJoin(students, eq(students.id, studentEnrollments.studentId))
    .leftJoin(
      studentAttendance,
      and(eq(studentAttendance.enrollmentId, studentEnrollments.id), lte(studentAttendance.attendanceDate, today)),
    )
    .where(and(eq(studentEnrollments.sectionId, sectionId), eq(studentEnrollments.status, "active"), isNull(students.deletedAt)))
    .groupBy(studentEnrollments.id, students.id)
    .orderBy(asc(studentEnrollments.rollNo), asc(students.fullName));
}

/** Day-by-day attendance of the section between two dates (days with no records are skipped). */
export async function sectionAttendanceTrend(sectionId: string, from: string, to: string): Promise<AttendanceDay[]> {
  const rows = await db
    .select({
      date: studentAttendance.attendanceDate,
      status: studentAttendance.status,
      n: sql<number>`count(*)::int`,
    })
    .from(studentAttendance)
    .innerJoin(studentEnrollments, eq(studentEnrollments.id, studentAttendance.enrollmentId))
    .where(
      and(
        eq(studentEnrollments.sectionId, sectionId),
        eq(studentEnrollments.status, "active"),
        gte(studentAttendance.attendanceDate, from),
        lte(studentAttendance.attendanceDate, to),
      ),
    )
    .groupBy(studentAttendance.attendanceDate, studentAttendance.status)
    .orderBy(asc(studentAttendance.attendanceDate));

  const days = new Map<string, AttendanceDay>();
  for (const r of rows) {
    const d = days.get(r.date) ?? { date: r.date, present: 0, absent: 0, late: 0, leave: 0 };
    if (r.status === "present") d.present = r.n;
    else if (r.status === "absent") d.absent = r.n;
    else if (r.status === "late") d.late = r.n;
    else if (r.status === "leave") d.leave = r.n;
    days.set(r.date, d);
  }
  return [...days.values()];
}
