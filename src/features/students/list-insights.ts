import "server-only";
import { and, eq, inArray, isNull, sql } from "drizzle-orm";
import { db } from "@/db/client";
import { studentAttendance, studentEnrollments, studentFees, students } from "@/db/schema";
import { tallyFromCounts, type Tally } from "@/features/attendance/history";
import { toCents } from "@/features/fees/money";
import { NIL_UUID } from "./queries";

/**
 * Numbers shown beside each row of the student list. Everything is fetched for
 * the ids on the CURRENT page only (one grouped query each), never per student.
 */

export interface StudentRowInsight {
  /** This month's attendance, or null when the viewer may not see attendance. */
  attendance: Tally | null;
  /** Unpaid balance and how many items are overdue (Admin only). */
  dueCents: number;
  overdueCount: number;
}

export async function studentRowInsights(
  ids: string[],
  opts: { monthStart: string; today: string; withAttendance: boolean; withFees: boolean },
): Promise<Map<string, StudentRowInsight>> {
  const out = new Map<string, StudentRowInsight>();
  if (ids.length === 0) return out;
  for (const id of ids) out.set(id, { attendance: null, dueCents: 0, overdueCount: 0 });

  const [attendance, fees] = await Promise.all([
    opts.withAttendance
      ? db
          .select({ studentId: studentEnrollments.studentId, status: studentAttendance.status, n: sql<number>`count(*)::int` })
          .from(studentAttendance)
          .innerJoin(studentEnrollments, eq(studentEnrollments.id, studentAttendance.enrollmentId))
          .where(
            and(
              inArray(studentEnrollments.studentId, ids),
              sql`${studentAttendance.attendanceDate} >= ${opts.monthStart}`,
              sql`${studentAttendance.attendanceDate} <= ${opts.today}`,
            ),
          )
          .groupBy(studentEnrollments.studentId, studentAttendance.status)
      : Promise.resolve([]),
    opts.withFees
      ? db
          .select({
            studentId: studentEnrollments.studentId,
            due: sql<string>`coalesce(sum(${studentFees.netAmount} - ${studentFees.paidAmount}), 0)::text`,
            overdue: sql<number>`count(*) filter (where ${studentFees.dueDate} < ${opts.today})::int`,
          })
          .from(studentFees)
          .innerJoin(studentEnrollments, eq(studentEnrollments.id, studentFees.enrollmentId))
          .where(and(inArray(studentEnrollments.studentId, ids), sql`${studentFees.status} in ('unpaid', 'partial')`))
          .groupBy(studentEnrollments.studentId)
      : Promise.resolve([]),
  ]);

  if (opts.withAttendance) {
    const byStudent = new Map<string, { status: string; n: number }[]>();
    for (const r of attendance) byStudent.set(r.studentId, [...(byStudent.get(r.studentId) ?? []), { status: r.status, n: r.n }]);
    for (const id of ids) out.get(id)!.attendance = tallyFromCounts(byStudent.get(id) ?? []);
  }
  for (const f of fees) {
    const row = out.get(f.studentId);
    if (row) {
      row.dueCents = toCents(f.due);
      row.overdueCount = f.overdue;
    }
  }
  return out;
}

export interface StudentListStats {
  active: number;
  boys: number;
  girls: number;
  /** Active students with no placement in the current session. */
  unplaced: number;
  /** Students with at least one overdue fee item (Admin only, else null). */
  overdueStudents: number | null;
}

export async function studentListStats(sessionId: string | null, today: string, withFees: boolean): Promise<StudentListStats> {
  const [counts, unplaced, overdue] = await Promise.all([
    db
      .select({
        active: sql<number>`count(*)::int`,
        boys: sql<number>`(count(*) filter (where ${students.gender} = 'male'))::int`,
        girls: sql<number>`(count(*) filter (where ${students.gender} = 'female'))::int`,
      })
      .from(students)
      .where(and(isNull(students.deletedAt), eq(students.status, "active"))),
    db
      .select({ n: sql<number>`count(*)::int` })
      .from(students)
      .leftJoin(
        studentEnrollments,
        and(eq(studentEnrollments.studentId, students.id), eq(studentEnrollments.sessionId, sessionId ?? NIL_UUID)),
      )
      .where(and(isNull(students.deletedAt), eq(students.status, "active"), isNull(studentEnrollments.id))),
    withFees
      ? db
          .select({ n: sql<number>`count(distinct ${studentEnrollments.studentId})::int` })
          .from(studentFees)
          .innerJoin(studentEnrollments, eq(studentEnrollments.id, studentFees.enrollmentId))
          .where(and(sql`${studentFees.status} in ('unpaid', 'partial')`, sql`${studentFees.dueDate} < ${today}`))
      : Promise.resolve(null),
  ]);
  return {
    active: counts[0]?.active ?? 0,
    boys: counts[0]?.boys ?? 0,
    girls: counts[0]?.girls ?? 0,
    unplaced: unplaced[0]?.n ?? 0,
    overdueStudents: overdue ? (overdue[0]?.n ?? 0) : null,
  };
}
