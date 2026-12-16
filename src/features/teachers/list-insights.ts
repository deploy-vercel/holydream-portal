import "server-only";
import { and, eq, inArray, isNull, sql } from "drizzle-orm";
import { db } from "@/db/client";
import { sections, teacherAssignments, teacherAttendance, teachers } from "@/db/schema";
import { tallyFromCounts, type Tally } from "@/features/attendance/history";
import { getCurrentSession } from "@/lib/school";

/**
 * Numbers shown beside each row of the teacher list. Fetched for the ids on the
 * CURRENT page only, one grouped query each, never per teacher.
 */

export interface TeacherRowInsight {
  /** Today's attendance status, or null when not marked yet. */
  today: string | null;
  /** This month's attendance. */
  month: Tally;
  /** Sections covered this session (class teacher or subject teacher). */
  sections: number;
  classTeacherOf: string[];
}

export async function teacherRowInsights(ids: string[], opts: { monthStart: string; today: string }): Promise<Map<string, TeacherRowInsight>> {
  const out = new Map<string, TeacherRowInsight>();
  if (ids.length === 0) return out;
  const session = await getCurrentSession();

  const [attendance, todayRows, owned, assigned] = await Promise.all([
    db
      .select({ teacherId: teacherAttendance.teacherId, status: teacherAttendance.status, n: sql<number>`count(*)::int` })
      .from(teacherAttendance)
      .where(
        and(
          inArray(teacherAttendance.teacherId, ids),
          sql`${teacherAttendance.attendanceDate} >= ${opts.monthStart}`,
          sql`${teacherAttendance.attendanceDate} <= ${opts.today}`,
        ),
      )
      .groupBy(teacherAttendance.teacherId, teacherAttendance.status),
    db
      .select({ teacherId: teacherAttendance.teacherId, status: teacherAttendance.status })
      .from(teacherAttendance)
      .where(and(inArray(teacherAttendance.teacherId, ids), eq(teacherAttendance.attendanceDate, opts.today))),
    session
      ? db
          .select({ teacherId: sections.classTeacherId, sectionId: sections.id, name: sql<string>`(select name from classes c where c.id = ${sections.classId}) || ' ' || ${sections.name}` })
          .from(sections)
          .where(and(eq(sections.sessionId, session.id), inArray(sections.classTeacherId, ids)))
      : Promise.resolve([]),
    session
      ? db
          .select({ teacherId: teacherAssignments.teacherId, sectionId: teacherAssignments.sectionId })
          .from(teacherAssignments)
          .where(and(eq(teacherAssignments.sessionId, session.id), inArray(teacherAssignments.teacherId, ids)))
      : Promise.resolve([]),
  ]);

  for (const id of ids) {
    const counts = attendance.filter((a) => a.teacherId === id).map((a) => ({ status: a.status, n: a.n }));
    const mine = owned.filter((o) => o.teacherId === id);
    const sectionIds = new Set([...mine.map((o) => o.sectionId), ...assigned.filter((a) => a.teacherId === id).map((a) => a.sectionId)]);
    out.set(id, {
      today: todayRows.find((t) => t.teacherId === id)?.status ?? null,
      month: tallyFromCounts(counts),
      sections: sectionIds.size,
      classTeacherOf: mine.map((o) => o.name),
    });
  }
  return out;
}

export interface TeacherListStats {
  active: number;
  onLeave: number;
  presentToday: number;
  /** Active teachers with no attendance mark for today. */
  unmarkedToday: number;
  classTeachers: number;
}

export async function teacherListStats(today: string): Promise<TeacherListStats> {
  const session = await getCurrentSession();
  const [counts, marks, classTeachers] = await Promise.all([
    db
      .select({
        active: sql<number>`(count(*) filter (where ${teachers.employmentStatus} = 'active'))::int`,
        onLeave: sql<number>`(count(*) filter (where ${teachers.employmentStatus} = 'on_leave'))::int`,
      })
      .from(teachers)
      .where(isNull(teachers.deletedAt)),
    db
      .select({
        present: sql<number>`(count(*) filter (where ${teacherAttendance.status} in ('present', 'late', 'half_day')))::int`,
        marked: sql<number>`count(*)::int`,
      })
      .from(teacherAttendance)
      .innerJoin(teachers, eq(teachers.id, teacherAttendance.teacherId))
      .where(and(eq(teacherAttendance.attendanceDate, today), isNull(teachers.deletedAt), eq(teachers.employmentStatus, "active"))),
    session
      ? db
          .select({ n: sql<number>`count(distinct ${sections.classTeacherId})::int` })
          .from(sections)
          .where(and(eq(sections.sessionId, session.id), sql`${sections.classTeacherId} is not null`))
      : Promise.resolve([{ n: 0 }]),
  ]);
  const active = counts[0]?.active ?? 0;
  return {
    active,
    onLeave: counts[0]?.onLeave ?? 0,
    presentToday: marks[0]?.present ?? 0,
    unmarkedToday: Math.max(active - (marks[0]?.marked ?? 0), 0),
    classTeachers: classTeachers[0]?.n ?? 0,
  };
}
