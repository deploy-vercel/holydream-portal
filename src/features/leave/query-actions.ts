"use server";

import { and, eq, isNull } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db/client";
import { students, teachers } from "@/db/schema";
import { daysBetween, todayIn } from "@/lib/dates";
import { secureQuery } from "@/lib/secure-query";
import { getSetting } from "@/lib/settings";
import { isoDate } from "@/lib/validators";
import { loadCalendar } from "./calendar";
import { findOverlap } from "./overlap";
import { checkLeaveWindow, schoolDaysBetween } from "./rules";

export interface LeavePreview {
  /** Calendar days in the range. */
  totalDays: number;
  /** School days: the ones that will actually count and be marked as leave. */
  schoolDays: number;
  /** Holidays and closures inside the range, left out of the count. */
  skipped: number;
  /** A message when the request cannot be made as asked, otherwise null. */
  problem: string | null;
  /** An existing request of this person that overlaps. */
  clash: { fromDate: string; toDate: string; status: string } | null;
}

/**
 * Live feedback while the form is filled in: how many school days the request
 * covers and whether it clashes with another. Advisory only: createLeaveAction
 * repeats every one of these checks when the request is actually made.
 */
export const previewLeaveQuery = secureQuery("leave.preview", {
  permission: "leave.request",
  rateLimitPerMinute: 60,
  schema: z.object({ fromDate: isoDate("from date"), toDate: isoDate("to date") }),
  handler: async ({ fromDate, toDate }, user): Promise<LeavePreview> => {
    const today = todayIn(await getSetting("school.timezone"));
    const problem = checkLeaveWindow(fromDate, toDate, today);
    const totalDays = Math.max(daysBetween(fromDate, toDate) + 1, 0);
    if (problem && toDate < fromDate) return { totalDays: 0, schoolDays: 0, skipped: 0, problem, clash: null };

    const calendar = await loadCalendar(db, fromDate, toDate);
    const schoolDays = schoolDaysBetween(fromDate, toDate, calendar).length;

    let clash: LeavePreview["clash"] = null;
    if (user.role === "student") {
      const [s] = await db.select({ id: students.id }).from(students).where(and(eq(students.userId, user.id), isNull(students.deletedAt))).limit(1);
      if (s) clash = await findOverlap(db, { studentId: s.id }, fromDate, toDate);
    } else if (user.role === "teacher") {
      const [t] = await db.select({ id: teachers.id }).from(teachers).where(and(eq(teachers.userId, user.id), isNull(teachers.deletedAt))).limit(1);
      if (t) clash = await findOverlap(db, { teacherId: t.id }, fromDate, toDate);
    }
    return { totalDays, schoolDays, skipped: totalDays - schoolDays, problem, clash };
  },
});
