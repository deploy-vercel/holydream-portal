import "server-only";
import { and, eq, gte, lte } from "drizzle-orm";
import type { DbOrTx } from "@/db/client";
import { academicEvents } from "@/db/schema";
import { getSettingTx } from "@/lib/settings";
import { expandClosedDates, type SchoolCalendar } from "./rules";

/** Weekly holidays plus every school-closed event that touches [from, to]. */
export async function loadCalendar(tx: DbOrTx, from: string, to: string): Promise<SchoolCalendar> {
  const weeklyHolidays = await getSettingTx(tx, "school.weekly_holidays");
  const events = await tx
    .select({ startDate: academicEvents.startDate, endDate: academicEvents.endDate })
    .from(academicEvents)
    .where(and(eq(academicEvents.isSchoolClosed, true), lte(academicEvents.startDate, to), gte(academicEvents.endDate, from)));
  return { weeklyHolidays, closedDates: expandClosedDates(events, from, to) };
}
