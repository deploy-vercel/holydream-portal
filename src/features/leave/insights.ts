import "server-only";
import { and, count, eq, inArray, sql } from "drizzle-orm";
import { db } from "@/db/client";
import { leaveRequests, studentAttendance, studentEnrollments, timetableEntries } from "@/db/schema";
import { isoWeekday } from "@/lib/dates";
import { loadCalendar } from "./calendar";
import { rangesOverlap, schoolDaysBetween } from "./rules";
import type { LeaveInsight } from "./types";

/**
 * The facts an approver wants in front of them before deciding. Loaded only for
 * the pending requests on the page (never for the whole history), and never from
 * anything the browser sent: every figure is read from the database here.
 */

interface Pending {
  id: string;
  studentId: string | null;
  teacherId: string | null;
  enrollmentId: string | null;
  fromDate: string;
  toDate: string;
}

export async function loadInsights(pending: Pending[], today: string): Promise<Map<string, LeaveInsight>> {
  const out = new Map<string, LeaveInsight>();
  if (pending.length === 0) return out;

  const from = pending.map((p) => p.fromDate).sort()[0];
  const to = pending.map((p) => p.toDate).sort().at(-1)!;
  const calendar = await loadCalendar(db, from, to);
  const year = today.slice(0, 4);

  // Approved leave that touches the window or this year: for "others away" and "days already taken".
  const approved = await db
    .select({
      id: leaveRequests.id,
      studentId: leaveRequests.studentId,
      teacherId: leaveRequests.teacherId,
      enrollmentId: leaveRequests.enrollmentId,
      fromDate: leaveRequests.fromDate,
      toDate: leaveRequests.toDate,
      schoolDays: leaveRequests.schoolDays,
    })
    .from(leaveRequests)
    .where(and(eq(leaveRequests.status, "approved"), sql`${leaveRequests.toDate} >= ${`${year}-01-01` < from ? `${year}-01-01` : from}`));

  const enrollmentIds = pending.map((p) => p.enrollmentId).filter((x): x is string => !!x);
  const sectionOf = new Map<string, string>();
  const attendance = new Map<string, { percent: number | null; here: Set<string> }>();
  if (enrollmentIds.length) {
    const everyId = [...new Set([...enrollmentIds, ...approved.map((a) => a.enrollmentId).filter((x): x is string => !!x)])];
    const sectionRows = await db.select({ id: studentEnrollments.id, sectionId: studentEnrollments.sectionId }).from(studentEnrollments).where(inArray(studentEnrollments.id, everyId));
    for (const r of sectionRows) sectionOf.set(r.id, r.sectionId);

    const rows = await db
      .select({ enrollmentId: studentAttendance.enrollmentId, date: studentAttendance.attendanceDate, status: studentAttendance.status })
      .from(studentAttendance)
      .where(inArray(studentAttendance.enrollmentId, enrollmentIds));
    for (const id of enrollmentIds) {
      const mine = rows.filter((r) => r.enrollmentId === id);
      const counted = mine.filter((r) => r.status !== "leave");
      const here = mine.filter((r) => r.status === "present" || r.status === "late");
      attendance.set(id, {
        percent: counted.length ? Math.round((here.length / counted.length) * 100) : null,
        here: new Set(here.map((r) => r.date)),
      });
    }
  }

  const teacherIds = pending.map((p) => p.teacherId).filter((x): x is string => !!x);
  const lessonsByDay = new Map<string, number[]>();
  if (teacherIds.length) {
    const rows = await db
      .select({ teacherId: timetableEntries.teacherId, day: timetableEntries.dayOfWeek, n: count() })
      .from(timetableEntries)
      .where(inArray(timetableEntries.teacherId, teacherIds))
      .groupBy(timetableEntries.teacherId, timetableEntries.dayOfWeek);
    for (const r of rows) {
      const perDay = lessonsByDay.get(r.teacherId) ?? Array<number>(8).fill(0);
      perDay[r.day] = r.n;
      lessonsByDay.set(r.teacherId, perDay);
    }
  }

  for (const p of pending) {
    const days = schoolDaysBetween(p.fromDate, p.toDate, calendar);
    const own = approved.filter((a) => a.id !== p.id && (p.studentId ? a.studentId === p.studentId : a.teacherId === p.teacherId));
    const section = p.enrollmentId ? sectionOf.get(p.enrollmentId) : undefined;
    const othersAway = approved.filter((a) => {
      if (a.id === p.id || !rangesOverlap(a.fromDate, a.toDate, p.fromDate, p.toDate)) return false;
      if (p.studentId) return !!a.studentId && a.studentId !== p.studentId && !!a.enrollmentId && !!section && sectionOf.get(a.enrollmentId) === section;
      return !!a.teacherId && a.teacherId !== p.teacherId;
    }).length;
    const att = p.enrollmentId ? attendance.get(p.enrollmentId) : undefined;

    out.set(p.id, {
      schoolDays: days.length,
      daysTakenThisYear: own.filter((a) => a.fromDate.startsWith(year)).reduce((sum, a) => sum + (a.schoolDays ?? 0), 0),
      othersAway,
      attendancePercent: att?.percent ?? null,
      presentConflicts: att ? days.filter((d) => att.here.has(d)).length : 0,
      lessonsAffected: p.teacherId ? days.reduce((sum, d) => sum + (lessonsByDay.get(p.teacherId!)?.[isoWeekday(d)] ?? 0), 0) : null,
    });
  }
  return out;
}
