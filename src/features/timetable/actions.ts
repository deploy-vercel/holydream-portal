"use server";

import { revalidatePath } from "next/cache";
import { and, eq, max, ne, sql } from "drizzle-orm";
import type { Tx } from "@/db/client";
import { AppError } from "@/lib/action-result";
import { secureAction } from "@/lib/secure-action";
import { timetableEntries, timetablePeriods } from "@/db/schema";
import { createPeriodSchema, deletePeriodSchema, updatePeriodSchema } from "./schemas";

/** The timetable lives on the section page; the teacher and student views read the same rows. */
function refresh() {
  revalidatePath("/admin/classes", "layout");
  revalidatePath("/teacher/timetable");
  revalidatePath("/student/timetable");
}

/* ------------------------------------------------------------------ */
/* Periods (the school-wide bell schedule)                             */
/* ------------------------------------------------------------------ */

/** Two periods overlap when each starts before the other ends. */
async function assertNoOverlap(tx: Tx, startTime: string, endTime: string, exceptId?: string) {
  const clash = await tx
    .select({ name: timetablePeriods.name })
    .from(timetablePeriods)
    .where(
      and(
        sql`${timetablePeriods.startTime} < ${endTime}::time`,
        sql`${timetablePeriods.endTime} > ${startTime}::time`,
        exceptId ? ne(timetablePeriods.id, exceptId) : undefined,
      ),
    )
    .limit(1);
  if (clash.length > 0) {
    throw new AppError("CONFLICT", `These times overlap with "${clash[0].name}".`, {
      startTime: [`Overlaps with ${clash[0].name}`],
    });
  }
}

export const createPeriodAction = secureAction("timetable.period_create", {
  permission: "timetable.manage",
  rateLimitPerMinute: 30,
  schema: createPeriodSchema,
  handler: async (input, { tx, audit }) => {
    await assertNoOverlap(tx, input.startTime, input.endTime);
    // sort_order is unique: always take the next free number so a deleted period can never collide.
    const [{ top }] = await tx.select({ top: max(timetablePeriods.sortOrder) }).from(timetablePeriods);
    const [row] = await tx
      .insert(timetablePeriods)
      .values({ ...input, sortOrder: (top ?? 0) + 1 })
      .returning();
    await audit({ action: "period.create", module: "timetable", recordType: "timetable_period", recordId: row.id, summary: `Created period ${row.name}` });
    refresh();
    return { id: row.id };
  },
});

export const updatePeriodAction = secureAction("timetable.period_update", {
  permission: "timetable.manage",
  rateLimitPerMinute: 30,
  schema: updatePeriodSchema,
  handler: async (input, { tx, audit }) => {
    const { id, ...data } = input;
    await assertNoOverlap(tx, data.startTime, data.endTime, id);
    const [row] = await tx.update(timetablePeriods).set(data).where(eq(timetablePeriods.id, id)).returning();
    if (!row) throw new AppError("NOT_FOUND", "Period not found.");
    await audit({ action: "period.update", module: "timetable", recordType: "timetable_period", recordId: id, summary: `Updated period ${row.name}` });
    refresh();
    return { id };
  },
});

export const deletePeriodAction = secureAction("timetable.period_delete", {
  permission: "timetable.manage",
  rateLimitPerMinute: 10,
  schema: deletePeriodSchema,
  handler: async (input, { tx, audit }) => {
    const [row] = await tx.select({ name: timetablePeriods.name }).from(timetablePeriods).where(eq(timetablePeriods.id, input.id)).limit(1);
    if (!row) throw new AppError("NOT_FOUND", "Period not found.");
    const [inUse] = await tx.select({ id: timetableEntries.id }).from(timetableEntries).where(eq(timetableEntries.periodId, input.id)).limit(1);
    if (inUse) throw new AppError("INVALID_STATE", `"${row.name}" still has lessons. Remove them first, or mark the period inactive.`);
    await tx.delete(timetablePeriods).where(eq(timetablePeriods.id, input.id));
    await audit({ action: "period.delete", module: "timetable", recordType: "timetable_period", recordId: input.id, summary: `Deleted period ${row.name}` });
    refresh();
    return { id: input.id };
  },
});
