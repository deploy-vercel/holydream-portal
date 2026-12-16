"use server";

import { revalidatePath } from "next/cache";
import { and, eq } from "drizzle-orm";
import type { Tx } from "@/db/client";
import { AppError } from "@/lib/action-result";
import { uniqueViolation } from "@/lib/db-errors";
import { secureAction } from "@/lib/secure-action";
import { classSubjects, sections, timetableEntries } from "@/db/schema";
import { createEntrySchema, deleteEntrySchema, updateEntrySchema } from "./schemas";

function refresh() {
  revalidatePath("/admin/classes", "layout");
  revalidatePath("/teacher/timetable");
  revalidatePath("/student/timetable");
}

/** Turns the database's double-booking constraints into messages a person can act on. */
function conflictFrom(error: unknown): AppError | null {
  const hit = uniqueViolation(error);
  if (!hit) return null;
  if (hit.constraint === "timetable_entries_teacher_slot_unique") {
    return new AppError("CONFLICT", "That teacher already teaches another section in this period.", { teacherId: ["Already booked in this period"] });
  }
  if (hit.constraint === "timetable_entries_section_slot_unique") {
    return new AppError("CONFLICT", "This section already has a lesson in that period.", { periodId: ["Already has a lesson"] });
  }
  return null;
}

/** The session always comes from the section, never from the browser, and the subject must belong to the class. */
async function resolveSection(tx: Tx, sectionId: string, subjectId: string) {
  const [section] = await tx
    .select({ sessionId: sections.sessionId, classId: sections.classId })
    .from(sections)
    .where(eq(sections.id, sectionId))
    .limit(1);
  if (!section) throw new AppError("NOT_FOUND", "Section not found.");
  const [offered] = await tx
    .select({ id: classSubjects.id })
    .from(classSubjects)
    .where(and(eq(classSubjects.sessionId, section.sessionId), eq(classSubjects.classId, section.classId), eq(classSubjects.subjectId, subjectId)))
    .limit(1);
  if (!offered) throw new AppError("INVALID_STATE", "That subject is not taught in this class this session.", { subjectId: ["Not part of this class"] });
  return section;
}

export const createEntryAction = secureAction("timetable.entry_create", {
  permission: "timetable.manage",
  rateLimitPerMinute: 60,
  schema: createEntrySchema,
  handler: async (input, { tx, audit }) => {
    const section = await resolveSection(tx, input.sectionId, input.subjectId);
    try {
      const [row] = await tx
        .insert(timetableEntries)
        .values({ ...input, sessionId: section.sessionId, room: input.room || null })
        .returning();
      await audit({ action: "timetable_entry.create", module: "timetable", recordType: "timetable_entry", recordId: row.id, summary: "Added a timetable lesson" });
      refresh();
      return { id: row.id };
    } catch (error) {
      throw conflictFrom(error) ?? error;
    }
  },
});

export const updateEntryAction = secureAction("timetable.entry_update", {
  permission: "timetable.manage",
  rateLimitPerMinute: 60,
  schema: updateEntrySchema,
  handler: async (input, { tx, audit }) => {
    const { id, ...data } = input;
    const section = await resolveSection(tx, data.sectionId, data.subjectId);
    try {
      const [row] = await tx
        .update(timetableEntries)
        .set({ ...data, sessionId: section.sessionId, room: data.room || null })
        .where(eq(timetableEntries.id, id))
        .returning();
      if (!row) throw new AppError("NOT_FOUND", "Lesson not found.");
      await audit({ action: "timetable_entry.update", module: "timetable", recordType: "timetable_entry", recordId: id, summary: "Updated a timetable lesson" });
      refresh();
      return { id };
    } catch (error) {
      throw conflictFrom(error) ?? error;
    }
  },
});

export const deleteEntryAction = secureAction("timetable.entry_delete", {
  permission: "timetable.manage",
  rateLimitPerMinute: 60,
  schema: deleteEntrySchema,
  handler: async (input, { tx, audit }) => {
    const deleted = await tx.delete(timetableEntries).where(eq(timetableEntries.id, input.id)).returning({ id: timetableEntries.id });
    if (deleted.length === 0) throw new AppError("NOT_FOUND", "Lesson not found.");
    await audit({ action: "timetable_entry.delete", module: "timetable", recordType: "timetable_entry", recordId: input.id, summary: "Deleted a timetable lesson" });
    refresh();
    return { id: input.id };
  },
});
