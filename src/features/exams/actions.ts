"use server";

import { revalidatePath } from "next/cache";
import { and, count, eq, inArray } from "drizzle-orm";
import { AppError } from "@/lib/action-result";
import { uniqueViolation } from "@/lib/db-errors";
import { secureAction } from "@/lib/secure-action";
import { examClasses, examinations, examResults, examSubjects, gradingScales, grades, marks } from "@/db/schema";
import { canChangeStatus } from "./exam-meta";
import { sortBandsDescending } from "./grading-bands";
import { changeExamClassStatusSchema, createExamSchema, createGradingScaleSchema, removeExamClassSchema, setupExamClassesSchema, updateExamSchema } from "./schemas";
import { listClassSubjects } from "@/features/academic/queries2";

function refresh() {
  revalidatePath("/admin/exams");
  revalidatePath("/admin/exams/[id]", "page");
  revalidatePath("/teacher/marks");
}

/* ------------------------------------------------------------------ */
/* Grading Scales                                                     */
/* ------------------------------------------------------------------ */

export const createGradingScaleAction = secureAction("exams.grading_create", {
  permission: "grading.manage",
  rateLimitPerMinute: 10,
  schema: createGradingScaleSchema,
  handler: async (input, { tx, audit }) => {
    try {
      if (input.isDefault) await tx.update(gradingScales).set({ isDefault: false }).where(eq(gradingScales.isDefault, true));
      const [scale] = await tx.insert(gradingScales).values({ name: input.name, description: input.description || null, isDefault: input.isDefault, isActive: true, maxGradePoint: input.maxGradePoint }).returning();
      // Highest band first: results read the bands in this order.
      const ordered = sortBandsDescending(input.grades).map((g, i) => ({ gradingScaleId: scale.id, ...g, sortOrder: i }));
      await tx.insert(grades).values(ordered);
      await audit({ action: "grading_scale.create", module: "exams", recordType: "grading_scale", recordId: scale.id, summary: `Created grading scale ${scale.name}` });
      refresh();
      return scale;
    } catch (error) {
      if (uniqueViolation(error)?.constraint === "grading_scales_name_unique") {
        throw new AppError("CONFLICT", "A grading scale with this name already exists.", { name: ["Already used"] });
      }
      throw error;
    }
  },
});

/* ------------------------------------------------------------------ */
/* Examinations                                                       */
/* ------------------------------------------------------------------ */

function examNameConflict(error: unknown): never {
  if (uniqueViolation(error)?.constraint === "examinations_session_name_unique") {
    throw new AppError("CONFLICT", "This session already has an exam with that name.", { name: ["Already used in this session"] });
  }
  throw error;
}

export const createExamAction = secureAction("exams.create", {
  permission: "exams.manage",
  rateLimitPerMinute: 20,
  schema: createExamSchema,
  handler: async (input, { tx, audit, user }) => {
    try {
      const [row] = await tx.insert(examinations).values({ ...input, resultWeight: input.resultWeight ?? "100", createdBy: user.id }).returning();
      await audit({ action: "exam.create", module: "exams", recordType: "examination", recordId: row.id, summary: `Created exam ${row.name}` });
      refresh();
      return row;
    } catch (error) {
      return examNameConflict(error);
    }
  },
});

export const updateExamAction = secureAction("exams.update", {
  permission: "exams.manage",
  rateLimitPerMinute: 20,
  schema: updateExamSchema,
  handler: async (input, { tx, audit }) => {
    const { id, ...data } = input;
    try {
      const [row] = await tx
        .update(examinations)
        .set({ ...data, startDate: data.startDate ?? null, endDate: data.endDate ?? null, resultWeight: data.resultWeight ?? "100" })
        .where(eq(examinations.id, id))
        .returning();
      if (!row) throw new AppError("NOT_FOUND", "Exam not found.");
      await audit({ action: "exam.update", module: "exams", recordType: "examination", recordId: id, summary: `Updated exam ${row.name}` });
      refresh();
      return row;
    } catch (error) {
      if (error instanceof AppError) throw error;
      return examNameConflict(error);
    }
  },
});

/* ------------------------------------------------------------------ */
/* Exam Classes                                                       */
/* ------------------------------------------------------------------ */

/** Adds one or more classes to an exam. Classes already in the exam are skipped, not an error. */
export const setupExamClassesAction = secureAction("exams.setup_class", {
  permission: "exams.manage",
  rateLimitPerMinute: 20,
  schema: setupExamClassesSchema,
  handler: async (input, { tx, audit }) => {
    const [exam] = await tx.select({ sessionId: examinations.sessionId, name: examinations.name }).from(examinations).where(eq(examinations.id, input.examinationId)).limit(1);
    if (!exam) throw new AppError("NOT_FOUND", "Exam not found.");

    const existing = await tx.select({ classId: examClasses.classId }).from(examClasses).where(eq(examClasses.examinationId, input.examinationId));
    const already = new Set(existing.map((r) => r.classId));
    const classIds = [...new Set(input.classIds)];
    const fresh = classIds.filter((id) => !already.has(id));

    let withoutSubjects = 0;
    for (const classId of fresh) {
      const [ec] = await tx.insert(examClasses).values({
        examinationId: input.examinationId,
        classId,
        gradingScaleId: input.gradingScaleId,
        overallPassPercent: input.overallPassPercent ?? null,
        requireApproval: input.requireApproval,
        status: "draft",
      }).returning();
      // Copy the class's subjects (with their full and pass marks) for this session.
      const subjectsOfClass = await listClassSubjects(exam.sessionId, classId);
      if (subjectsOfClass.length === 0) withoutSubjects++;
      else {
        await tx.insert(examSubjects).values(subjectsOfClass.map((s) => ({
          examClassId: ec.id, subjectId: s.subjectId, fullMarks: s.fullMarks, passMarks: s.passMarks,
          isOptional: s.isOptional, countsInTotal: s.countsInTotal, sortOrder: s.sortOrder,
        })));
      }
      await audit({ action: "exam_class.setup", module: "exams", recordType: "exam_class", recordId: ec.id, summary: `Added a class to ${exam.name}` });
    }
    refresh();
    return { added: fresh.length, skipped: classIds.length - fresh.length, withoutSubjects };
  },
});

export const changeExamClassStatusAction = secureAction("exams.change_status", {
  permission: "exams.manage",
  rateLimitPerMinute: 30,
  schema: changeExamClassStatusSchema,
  handler: async (input, { tx, audit }) => {
    const [current] = await tx.select().from(examClasses).where(eq(examClasses.id, input.id)).limit(1);
    if (!current) throw new AppError("NOT_FOUND", "Exam class not found.");
    if (current.status === input.status) return current;
    if (!canChangeStatus(current.status, input.status)) {
      throw new AppError("INVALID_STATE", current.status === "published" || input.status === "published"
        ? "Use Publish or Unpublish to change the published state."
        : "That status change is not allowed from here.");
    }
    if (input.status === "marks_entry" && current.status === "draft") {
      const [{ n }] = await tx.select({ n: count() }).from(examSubjects).where(eq(examSubjects.examClassId, input.id));
      if (n === 0) throw new AppError("INVALID_STATE", "This class has no subjects yet. Add subjects to the class before opening marks entry.");
    }
    const data: Partial<typeof examClasses.$inferInsert> = { status: input.status };
    if (input.status === "marks_entry") data.marksLockedAt = null;
    if (input.status === "completed") data.marksLockedAt = new Date();
    const [row] = await tx.update(examClasses).set(data).where(eq(examClasses.id, input.id)).returning();
    await audit({ action: "exam_class.status_change", module: "exams", recordType: "exam_class", recordId: input.id, summary: `Changed status from ${current.status} to ${input.status}` });
    refresh();
    return row;
  },
});

/** Removes a class from an exam. Only allowed while it is a draft with no marks or results. */
export const removeExamClassAction = secureAction("exams.remove_class", {
  permission: "exams.manage",
  rateLimitPerMinute: 20,
  schema: removeExamClassSchema,
  handler: async (input, { tx, audit }) => {
    const [ec] = await tx.select().from(examClasses).where(eq(examClasses.id, input.id)).limit(1);
    if (!ec) throw new AppError("NOT_FOUND", "Exam class not found.");
    if (ec.status !== "draft") throw new AppError("INVALID_STATE", "Only a class still in draft can be removed. Move it back to draft first.");
    const subjectIds = (await tx.select({ id: examSubjects.id }).from(examSubjects).where(eq(examSubjects.examClassId, ec.id))).map((s) => s.id);
    const [{ m }] = subjectIds.length
      ? await tx.select({ m: count() }).from(marks).where(inArray(marks.examSubjectId, subjectIds))
      : [{ m: 0 }];
    const [{ r }] = await tx.select({ r: count() }).from(examResults).where(and(eq(examResults.examClassId, ec.id)));
    if (m > 0 || r > 0) throw new AppError("INVALID_STATE", "Marks or results already exist for this class, so it cannot be removed.");
    await tx.delete(examSubjects).where(eq(examSubjects.examClassId, ec.id));
    await tx.delete(examClasses).where(eq(examClasses.id, ec.id));
    await audit({ action: "exam_class.remove", module: "exams", recordType: "exam_class", recordId: ec.id, summary: "Removed a class from an exam" });
    refresh();
    return { id: ec.id };
  },
});
