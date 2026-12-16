import "server-only";
import { and, asc, eq, sql } from "drizzle-orm";
import { db } from "@/db/client";
import { classes, sections, studentEnrollments, students, payments, paymentMethods, studentAttendance } from "@/db/schema";
import { monthRange } from "@/lib/dates";

/** Class list with roll numbers. */
export async function classListReport(sessionId: string, classId?: string) {
  return db
    .select({ studentName: students.fullName, studentCode: students.studentCode, rollNo: studentEnrollments.rollNo, className: classes.name, sectionName: sections.name, guardianPhone: sql<string>`f.guardian_phone` })
    .from(studentEnrollments)
    .innerJoin(students, eq(students.id, studentEnrollments.studentId))
    .innerJoin(classes, eq(classes.id, studentEnrollments.classId))
    .innerJoin(sections, eq(sections.id, studentEnrollments.sectionId))
    .innerJoin(sql`families f`, eq(sql`f.id`, students.familyId))
    .where(and(eq(studentEnrollments.sessionId, sessionId), eq(studentEnrollments.status, "active"), classId ? eq(studentEnrollments.classId, classId) : undefined))
    .orderBy(asc(classes.levelOrder), asc(sections.name), asc(studentEnrollments.rollNo));
}

/** Fee collection summary for a date range. */
export async function feeCollectionReport(dateFrom: string, dateTo: string) {
  return db
    .select({ receiptNo: payments.receiptNo, studentName: students.fullName, studentCode: students.studentCode, paymentDate: payments.paymentDate, amount: payments.amount, methodName: paymentMethods.name, status: payments.status })
    .from(payments)
    .innerJoin(students, eq(students.id, payments.studentId))
    .innerJoin(paymentMethods, eq(paymentMethods.id, payments.methodId))
    .where(and(sql`${payments.paymentDate} >= ${dateFrom}`, sql`${payments.paymentDate} <= ${dateTo}`))
    .orderBy(asc(payments.paymentDate), asc(payments.receiptNo));
}

/**
 * Attendance report for a section and a month (YYYY-MM). The range is [first of month, first of next month),
 * so months shorter than 31 days work: the old "-31" end date is not a valid date in most months.
 */
export async function attendanceReport(sectionId: string, month: string) {
  const { start, end } = monthRange(`${month}-01`);
  return db
    .select({ studentName: students.fullName, studentCode: students.studentCode, rollNo: studentEnrollments.rollNo, present: sql<number>`count(case when ${studentAttendance.status} = 'present' then 1 end)::int`, late: sql<number>`count(case when ${studentAttendance.status} = 'late' then 1 end)::int`, absent: sql<number>`count(case when ${studentAttendance.status} = 'absent' then 1 end)::int`, leave: sql<number>`count(case when ${studentAttendance.status} = 'leave' then 1 end)::int`, total: sql<number>`count(${studentAttendance.id})::int` })
    .from(studentEnrollments)
    .innerJoin(students, eq(students.id, studentEnrollments.studentId))
    .leftJoin(studentAttendance, and(eq(studentAttendance.enrollmentId, studentEnrollments.id), sql`${studentAttendance.attendanceDate} >= ${start}`, sql`${studentAttendance.attendanceDate} < ${end}`))
    .where(and(eq(studentEnrollments.sectionId, sectionId), eq(studentEnrollments.status, "active")))
    .groupBy(students.id, studentEnrollments.id)
    .orderBy(asc(studentEnrollments.rollNo), asc(students.fullName));
}
