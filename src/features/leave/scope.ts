import "server-only";
import { and, eq, gte, ilike, inArray, isNotNull, or, sql, type SQL } from "drizzle-orm";
import { db } from "@/db/client";
import { leaveRequests, sections, studentEnrollments, students, teachers } from "@/db/schema";
import { likePattern } from "@/lib/list-params";
import type { LeaveView } from "./types";

/**
 * Who a board is for. The scope is built on the server from the signed-in user,
 * never from a request parameter, so a class teacher can only ever list their own
 * sections' students and a student or teacher only their own requests.
 */
export type LeaveScope =
  | { kind: "all" }
  | { kind: "class"; teacherId: string; sessionId: string }
  | { kind: "mine"; teacherId: string | null; studentId: string | null };

export interface LeaveFilters {
  view: LeaveView;
  q?: string;
  /** "student" | "teacher" | "" (both). Only meaningful on the all-school board. */
  person?: string;
  type?: string;
  today: string;
}

export function scopeWhere(scope: LeaveScope): SQL | undefined {
  if (scope.kind === "all") return undefined;
  if (scope.kind === "mine") {
    if (scope.teacherId) return eq(leaveRequests.teacherId, scope.teacherId);
    if (scope.studentId) return eq(leaveRequests.studentId, scope.studentId);
    return sql`false`;
  }
  const inMySections = db
    .select({ id: studentEnrollments.id })
    .from(studentEnrollments)
    .innerJoin(sections, eq(sections.id, studentEnrollments.sectionId))
    .where(and(eq(sections.classTeacherId, scope.teacherId), eq(sections.sessionId, scope.sessionId)));
  return and(isNotNull(leaveRequests.studentId), inArray(leaveRequests.enrollmentId, inMySections));
}

function viewWhere(view: LeaveView, today: string): SQL | undefined {
  switch (view) {
    case "pending":
      return eq(leaveRequests.status, "pending");
    case "active":
      return and(eq(leaveRequests.status, "approved"), gte(leaveRequests.toDate, today));
    case "history":
      return or(
        inArray(leaveRequests.status, ["rejected", "cancelled"]),
        and(eq(leaveRequests.status, "approved"), sql`${leaveRequests.toDate} < ${today}`),
      );
    default:
      return undefined;
  }
}

/** The WHERE clause for a board. Callers must join `students` and `teachers` (the search uses both). */
export function filterWhere(scope: LeaveScope, f: LeaveFilters): SQL | undefined {
  const parts: (SQL | undefined)[] = [scopeWhere(scope), viewWhere(f.view, f.today)];
  if (f.person === "student") parts.push(isNotNull(leaveRequests.studentId));
  if (f.person === "teacher") parts.push(isNotNull(leaveRequests.teacherId));
  if (f.type) parts.push(eq(leaveRequests.leaveType, f.type));
  if (f.q) {
    const pattern = likePattern(f.q);
    parts.push(
      or(ilike(students.fullName, pattern), ilike(teachers.fullName, pattern), ilike(students.studentCode, pattern), ilike(teachers.employeeId, pattern)),
    );
  }
  return and(...parts);
}
