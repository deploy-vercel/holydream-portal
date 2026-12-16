import "server-only";
import { and, count, desc, eq, gte, or } from "drizzle-orm";
import { db } from "@/db/client";
import { classes, leaveRequests, sections, studentEnrollments, students, teachers, users } from "@/db/schema";
import { isOwnLeave, type LeaveActor } from "./access";
import { displayStatus, mayDecide } from "./rules";
import { filterWhere, scopeWhere, type LeaveFilters, type LeaveScope } from "./scope";
import type { BoardRow } from "./summary";
import type { LeaveItem, LeaveView } from "./types";

export type { LeaveFilters, LeaveScope } from "./scope";

export async function listLeave(actor: LeaveActor, scope: LeaveScope, f: LeaveFilters, page: { size: number; offset: number }) {
  const where = filterWhere(scope, f);
  const [rows, total] = await Promise.all([
    db
      .select({
        id: leaveRequests.id,
        studentId: leaveRequests.studentId,
        teacherId: leaveRequests.teacherId,
        enrollmentId: leaveRequests.enrollmentId,
        requestedBy: leaveRequests.requestedBy,
        studentName: students.fullName,
        studentCode: students.studentCode,
        studentPhoto: students.photoFileId,
        teacherName: teachers.fullName,
        teacherCode: teachers.employeeId,
        teacherPhoto: teachers.photoFileId,
        className: classes.name,
        sectionName: sections.name,
        rollNo: studentEnrollments.rollNo,
        classTeacherId: sections.classTeacherId,
        leaveType: leaveRequests.leaveType,
        fromDate: leaveRequests.fromDate,
        toDate: leaveRequests.toDate,
        schoolDays: leaveRequests.schoolDays,
        reason: leaveRequests.reason,
        status: leaveRequests.status,
        decidedBy: leaveRequests.decidedBy,
        decidedByName: users.name,
        decidedAt: leaveRequests.decidedAt,
        decisionNote: leaveRequests.decisionNote,
        createdAt: leaveRequests.createdAt,
      })
      .from(leaveRequests)
      .leftJoin(students, eq(students.id, leaveRequests.studentId))
      .leftJoin(teachers, eq(teachers.id, leaveRequests.teacherId))
      .leftJoin(studentEnrollments, eq(studentEnrollments.id, leaveRequests.enrollmentId))
      .leftJoin(sections, eq(sections.id, studentEnrollments.sectionId))
      .leftJoin(classes, eq(classes.id, studentEnrollments.classId))
      .leftJoin(users, eq(users.id, leaveRequests.decidedBy))
      .where(where)
      .orderBy(desc(leaveRequests.createdAt), desc(leaveRequests.id))
      .limit(page.size)
      .offset(page.offset),
    db
      .select({ n: count() })
      .from(leaveRequests)
      .leftJoin(students, eq(students.id, leaveRequests.studentId))
      .leftJoin(teachers, eq(teachers.id, leaveRequests.teacherId))
      .where(where),
  ]);

  const items: LeaveItem[] = rows.map((r) => {
    const kind = r.studentId ? ("student" as const) : ("teacher" as const);
    const decide = mayDecide(actor, { requestedBy: r.requestedBy, kind, classTeacherId: r.classTeacherId });
    const mine = isOwnLeave(actor, r);
    return {
      id: r.id,
      kind,
      personId: (r.studentId ?? r.teacherId)!,
      name: (kind === "student" ? r.studentName : r.teacherName) ?? "Unknown",
      code: kind === "student" ? r.studentCode : r.teacherCode,
      photoFileId: kind === "student" ? r.studentPhoto : r.teacherPhoto,
      className: r.className,
      sectionName: r.sectionName,
      rollNo: r.rollNo,
      leaveType: r.leaveType,
      fromDate: r.fromDate,
      toDate: r.toDate,
      schoolDays: r.schoolDays,
      reason: r.reason,
      status: displayStatus(r.status, r.decidedBy, r.requestedBy),
      createdAt: r.createdAt.toISOString(),
      decidedByName: r.decidedByName,
      decidedAt: r.decidedAt ? r.decidedAt.toISOString() : null,
      decisionNote: r.decisionNote,
      mine,
      canDecide: decide && r.status === "pending",
      canRevoke: decide && r.status === "approved" && r.toDate >= f.today,
      canCancel: mine && (r.status === "pending" || (r.status === "approved" && r.fromDate > f.today)),
    };
  });
  // The pending requests this person can decide: the ones worth loading approver insights for.
  const forInsight = rows
    .filter((r) => r.status === "pending" && items.find((i) => i.id === r.id)?.canDecide)
    .map((r) => ({ id: r.id, studentId: r.studentId, teacherId: r.teacherId, enrollmentId: r.enrollmentId, fromDate: r.fromDate, toDate: r.toDate }));
  return { items, total: total[0]?.n ?? 0, forInsight };
}

/** Counts for the view tabs (same scope and search, ignoring the tab itself). */
export async function viewCounts(scope: LeaveScope, f: Omit<LeaveFilters, "view">): Promise<Record<LeaveView, number>> {
  const views: LeaveView[] = ["pending", "active", "history", "all"];
  const counts = await Promise.all(
    views.map(async (view) => {
      const [row] = await db
        .select({ n: count() })
        .from(leaveRequests)
        .leftJoin(students, eq(students.id, leaveRequests.studentId))
        .leftJoin(teachers, eq(teachers.id, leaveRequests.teacherId))
        .where(filterWhere(scope, { ...f, view }));
      return [view, row?.n ?? 0] as const;
    }),
  );
  return Object.fromEntries(counts) as Record<LeaveView, number>;
}

/** Slim rows behind the stat cards and the outlook strip: this year's approved leave plus everything pending. */
export async function boardRows(scope: LeaveScope, today: string): Promise<(BoardRow & { leaveType: string })[]> {
  const yearStart = `${today.slice(0, 4)}-01-01`;
  const rows = await db
    .select({
      studentId: leaveRequests.studentId,
      status: leaveRequests.status,
      fromDate: leaveRequests.fromDate,
      toDate: leaveRequests.toDate,
      schoolDays: leaveRequests.schoolDays,
      leaveType: leaveRequests.leaveType,
    })
    .from(leaveRequests)
    .where(and(scopeWhere(scope), or(eq(leaveRequests.status, "pending"), and(eq(leaveRequests.status, "approved"), gte(leaveRequests.toDate, yearStart)))))
    .limit(2000);
  return rows.map((r) => ({
    kind: r.studentId ? ("student" as const) : ("teacher" as const),
    status: r.status,
    fromDate: r.fromDate,
    toDate: r.toDate,
    schoolDays: r.schoolDays,
    leaveType: r.leaveType,
  }));
}
