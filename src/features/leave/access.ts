import "server-only";
import { and, eq } from "drizzle-orm";
import { db, type DbOrTx } from "@/db/client";
import { sections, studentEnrollments } from "@/db/schema";
import { can } from "@/lib/authorize";
import type { CurrentUser } from "@/lib/current-user";
import { teacherIdFor } from "@/features/files/access";
import { studentIdForUser } from "@/features/students/own";
import { mayDecide, type DecideActor } from "./rules";
import type { LeaveRow } from "./sync";

/** Who the signed-in person is, as far as leave is concerned. Loaded from the session user, never from the request. */
export interface LeaveActor extends DecideActor {
  role: CurrentUser["role"];
  studentId: string | null;
}

export async function loadLeaveActor(user: CurrentUser): Promise<LeaveActor> {
  const [approveAll, approveStudents, teacherId, studentId] = await Promise.all([
    can(user, "leave.approve"),
    can(user, "leave.approve_students"),
    user.role === "teacher" ? teacherIdFor(db, user.id) : Promise.resolve(null),
    user.role === "student" ? studentIdForUser(user.id) : Promise.resolve(null),
  ]);
  return { userId: user.id, role: user.role, teacherId, studentId, approveAll, approveStudents };
}

/** The class teacher of the section a leave request belongs to (student requests only). */
export async function classTeacherOfLeave(tx: DbOrTx, leave: Pick<LeaveRow, "enrollmentId">): Promise<string | null> {
  if (!leave.enrollmentId) return null;
  const [row] = await tx
    .select({ classTeacherId: sections.classTeacherId })
    .from(studentEnrollments)
    .innerJoin(sections, eq(sections.id, studentEnrollments.sectionId))
    .where(and(eq(studentEnrollments.id, leave.enrollmentId)))
    .limit(1);
  return row?.classTeacherId ?? null;
}

/** Server-side gate used by every decision action: re-derived from the database, never trusted from the browser. */
export async function actorMayDecide(tx: DbOrTx, actor: LeaveActor, leave: LeaveRow): Promise<boolean> {
  const kind = leave.studentId ? "student" : "teacher";
  const classTeacherId = kind === "student" ? await classTeacherOfLeave(tx, leave) : null;
  return mayDecide(actor, { requestedBy: leave.requestedBy, kind, classTeacherId });
}

/** True when the request belongs to the actor (own teacher or student record). */
export function isOwnLeave(actor: LeaveActor, leave: Pick<LeaveRow, "teacherId" | "studentId" | "requestedBy">): boolean {
  if (leave.requestedBy && leave.requestedBy === actor.userId) return true;
  if (leave.teacherId && leave.teacherId === actor.teacherId) return true;
  if (leave.studentId && leave.studentId === actor.studentId) return true;
  return false;
}
