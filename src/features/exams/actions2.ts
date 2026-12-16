"use server";

import { revalidatePath } from "next/cache";
import { and, eq, inArray } from "drizzle-orm";
import { examClasses, examinations, examSubjects, marks, studentEnrollments, teacherAssignments } from "@/db/schema";
import { getTeacherByUserId } from "@/features/dashboard/teacher-queries";
import { AppError } from "@/lib/action-result";
import { secureAction } from "@/lib/secure-action";
import { parseMarkCell } from "./marks-entry";
import { marksEntrySchema } from "./schemas";

function refresh() {
  revalidatePath("/admin/exams");
  revalidatePath("/admin/exams/[id]", "page");
  revalidatePath("/teacher/marks");
}

export const saveMarksAction = secureAction("marks.save", {
  permission: "marks.enter",
  rateLimitPerMinute: 60,
  schema: marksEntrySchema,
  handler: async (input, { tx, audit, user }) => {
    const [es] = await tx
      .select({
        subjectId: examSubjects.subjectId,
        fullMarks: examSubjects.fullMarks,
        examClassId: examSubjects.examClassId,
        classId: examClasses.classId,
        status: examClasses.status,
        sessionId: examinations.sessionId,
      })
      .from(examSubjects)
      .innerJoin(examClasses, eq(examClasses.id, examSubjects.examClassId))
      .innerJoin(examinations, eq(examinations.id, examClasses.examinationId))
      .where(eq(examSubjects.id, input.examSubjectId))
      .limit(1);
    if (!es) throw new AppError("NOT_FOUND", "Exam subject not found.");
    // Marks are only editable while entry is open, for admins as well as teachers.
    if (es.status !== "marks_entry") throw new AppError("INVALID_STATE", "Marks entry is not open for this exam.");

    // Every student must belong to this exam's class and session, and be unique in the request.
    const enrollmentIds = input.records.map((r) => r.enrollmentId);
    if (new Set(enrollmentIds).size !== enrollmentIds.length) throw new AppError("VALIDATION", "A student appears twice in this request.");
    const rows = await tx
      .select({ id: studentEnrollments.id, sectionId: studentEnrollments.sectionId, classId: studentEnrollments.classId, sessionId: studentEnrollments.sessionId })
      .from(studentEnrollments)
      .where(inArray(studentEnrollments.id, enrollmentIds));
    if (rows.length !== enrollmentIds.length || rows.some((r) => r.classId !== es.classId || r.sessionId !== es.sessionId)) {
      throw new AppError("FORBIDDEN", "Some students do not belong to this exam class.");
    }

    if (user.role !== "admin") {
      const teacher = await getTeacherByUserId(user.id);
      if (!teacher) throw new AppError("FORBIDDEN", "You are not a teacher.");
      const assigned = await tx
        .select({ sectionId: teacherAssignments.sectionId })
        .from(teacherAssignments)
        .where(and(eq(teacherAssignments.teacherId, teacher.id), eq(teacherAssignments.sessionId, es.sessionId), eq(teacherAssignments.subjectId, es.subjectId)));
      const allowed = new Set(assigned.map((a) => a.sectionId));
      if (rows.some((r) => !allowed.has(r.sectionId))) {
        throw new AppError("FORBIDDEN", "You can only enter marks for subjects and sections you teach.");
      }
    }

    // Validate every value against the subject's full marks (the browser checks too, this is the real rule).
    const fullMarks = Number(es.fullMarks);
    const now = new Date();
    const clean = input.records.map((r) => {
      const text = r.markStatus === "scored" ? (r.marksObtained ?? "") : r.markStatus === "absent" ? "A" : r.markStatus === "exempt" ? "E" : "";
      const parsed = parseMarkCell(text, fullMarks);
      if (parsed.error || (r.markStatus === "scored" && parsed.status !== "scored")) {
        throw new AppError("VALIDATION", parsed.error ?? "Enter marks for every student marked as scored.", { records: [parsed.error ?? "Enter marks"] });
      }
      return { enrollmentId: r.enrollmentId, markStatus: parsed.status, marksObtained: parsed.marks };
    });

    // Locked marks stay as they are.
    const locked = new Set(
      (await tx.select({ enrollmentId: marks.enrollmentId }).from(marks).where(and(eq(marks.examSubjectId, input.examSubjectId), eq(marks.isLocked, true), inArray(marks.enrollmentId, enrollmentIds)))).map((m) => m.enrollmentId),
    );
    const writable = clean.filter((r) => !locked.has(r.enrollmentId));

    for (const r of writable) {
      await tx.insert(marks).values({ examSubjectId: input.examSubjectId, enrollmentId: r.enrollmentId, markStatus: r.markStatus, marksObtained: r.marksObtained, enteredBy: user.id, enteredAt: now })
        .onConflictDoUpdate({ target: [marks.examSubjectId, marks.enrollmentId], set: { markStatus: r.markStatus, marksObtained: r.marksObtained, enteredBy: user.id, enteredAt: now } });
    }
    await audit({ action: "marks.save", module: "exams", recordType: "marks", recordId: input.examSubjectId, summary: `Saved marks for ${writable.length} students` });
    refresh();
    return { count: writable.length, locked: locked.size };
  },
});
