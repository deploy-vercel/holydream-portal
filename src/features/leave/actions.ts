"use server";

import { and, eq, isNull } from "drizzle-orm";
import { leaveRequests, studentEnrollments, students, teachers } from "@/db/schema";
import { AppError } from "@/lib/action-result";
import { formatDate, todayIn } from "@/lib/dates";
import { secureAction } from "@/lib/secure-action";
import { getSettingTx } from "@/lib/settings";
import { loadCalendar } from "./calendar";
import { findOverlap } from "./overlap";
import { checkLeaveWindow, schoolDaysBetween } from "./rules";
import { refreshLeave } from "./refresh";
import { createLeaveSchema, STUDENT_LEAVE_TYPES } from "./schemas";

/**
 * Requesting leave. Who is asking is decided here, from the login: a person is
 * either a student or a teacher, and the browser never says which.
 */

type Who = { teacherId: string; studentId?: undefined; enrollmentId?: undefined } | { studentId: string; enrollmentId: string; teacherId?: undefined };

export const createLeaveAction = secureAction("leave.create", {
  permission: "leave.request",
  rateLimitPerMinute: 10,
  schema: createLeaveSchema,
  handler: async (input, { tx, audit, user }) => {
    const today = todayIn(await getSettingTx(tx, "school.timezone"));
    const windowError = checkLeaveWindow(input.fromDate, input.toDate, today);
    if (windowError) throw new AppError("VALIDATION", windowError, { toDate: [windowError] });

    let who: Who;
    if (user.role === "student") {
      if (!(STUDENT_LEAVE_TYPES as readonly string[]).includes(input.leaveType)) {
        throw new AppError("VALIDATION", "Choose casual, sick or other leave.", { leaveType: ["Choose casual, sick or other leave."] });
      }
      const [s] = await tx
        .select({ id: students.id })
        .from(students)
        .where(and(eq(students.userId, user.id), eq(students.status, "active"), isNull(students.deletedAt)))
        .limit(1);
      if (!s) throw new AppError("NOT_FOUND", "Your student record is not active.");
      const [enrollment] = await tx
        .select({ id: studentEnrollments.id })
        .from(studentEnrollments)
        .where(and(eq(studentEnrollments.studentId, s.id), eq(studentEnrollments.status, "active")))
        .limit(1);
      if (!enrollment) throw new AppError("INVALID_STATE", "You are not enrolled in a class right now, so there is nobody to approve leave.");
      who = { studentId: s.id, enrollmentId: enrollment.id };
    } else if (user.role === "teacher") {
      const [t] = await tx
        .select({ id: teachers.id })
        .from(teachers)
        .where(and(eq(teachers.userId, user.id), eq(teachers.employmentStatus, "active"), isNull(teachers.deletedAt)))
        .limit(1);
      if (!t) throw new AppError("NOT_FOUND", "Your teacher profile is not active.");
      who = { teacherId: t.id };
    } else {
      throw new AppError("FORBIDDEN", "Admins do not request leave here.");
    }

    const clash = await findOverlap(tx, who, input.fromDate, input.toDate);
    if (clash) {
      const message = `You already have a ${clash.status} request for ${formatDate(clash.fromDate)} to ${formatDate(clash.toDate)}. Cancel it first or pick other dates.`;
      throw new AppError("CONFLICT", message, { fromDate: [message] });
    }

    const calendar = await loadCalendar(tx, input.fromDate, input.toDate);
    const days = schoolDaysBetween(input.fromDate, input.toDate, calendar).length;
    if (days === 0) {
      const message = "Every day in that range is already a holiday, so there is nothing to request.";
      throw new AppError("VALIDATION", message, { fromDate: [message] });
    }

    const [row] = await tx
      .insert(leaveRequests)
      .values({ ...who, requestedBy: user.id, leaveType: input.leaveType, fromDate: input.fromDate, toDate: input.toDate, reason: input.reason, schoolDays: days })
      .returning();
    await audit({
      action: "leave.create",
      module: "leave",
      recordType: "leave_request",
      recordId: row.id,
      summary: `${user.role === "student" ? "Student" : "Teacher"} leave request: ${input.leaveType}, ${input.fromDate} to ${input.toDate} (${days} school days)`,
    });
    refreshLeave();
    return { id: row.id, schoolDays: days };
  },
});
