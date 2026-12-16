"use server";

import { revalidatePath } from "next/cache";
import { and, eq, inArray, sql } from "drizzle-orm";
import { AppError } from "@/lib/action-result";
import { secureAction } from "@/lib/secure-action";
import { examClasses, examinations, examResults, examResultSubjects, examSubjects, grades, marks, studentEnrollments } from "@/db/schema";
import { calculateOverallResult, calculateSubjectResults, assignPositions, type GradeBand } from "./grading";
import { calculateResultsSchema } from "./schemas";

function refresh() {
  revalidatePath("/admin/exams");
  revalidatePath("/admin/exams/[id]", "page");
  revalidatePath("/teacher/marks");
}

export const calculateResultsAction = secureAction("results.calculate", {
  permission: "results.calculate",
  rateLimitPerMinute: 10,
  schema: calculateResultsSchema,
  handler: async (input, { tx, audit }) => {
    const [ec] = await tx.select().from(examClasses).where(eq(examClasses.id, input.examClassId)).limit(1);
    if (!ec) throw new AppError("NOT_FOUND", "Exam class not found.");
    if (ec.status === "draft") throw new AppError("INVALID_STATE", "Open marks entry and enter marks before calculating results.");
    if (ec.status === "published") throw new AppError("INVALID_STATE", "Unpublish the results before recalculating them.");

    const bands = await tx.select().from(grades).where(eq(grades.gradingScaleId, ec.gradingScaleId)).orderBy(grades.sortOrder);
    const gradeBands: GradeBand[] = bands.map((b) => ({ gradeLabel: b.gradeLabel, minPercent: b.minPercent, maxPercent: b.maxPercent, gradePoint: b.gradePoint ?? "0", isFail: b.isFail }));

    const esList = await tx.select().from(examSubjects).where(eq(examSubjects.examClassId, input.examClassId)).orderBy(examSubjects.sortOrder);
    if (esList.length === 0) throw new AppError("INVALID_STATE", "This class has no subjects, so there is nothing to calculate.");
    const allMarks = await tx.select().from(marks).where(inArray(marks.examSubjectId, esList.map((es) => es.id)));

    // Every active student of the class gets a result. Someone with no marks yet is "incomplete", not skipped.
    const [exam] = await tx.select({ sessionId: examinations.sessionId }).from(examinations).where(eq(examinations.id, ec.examinationId)).limit(1);
    const enrolled = await tx
      .select({ id: studentEnrollments.id })
      .from(studentEnrollments)
      .where(and(eq(studentEnrollments.classId, ec.classId), eq(studentEnrollments.sessionId, exam.sessionId), eq(studentEnrollments.status, "active")));

    const byEnrollment = new Map<string, typeof allMarks>();
    for (const e of enrolled) byEnrollment.set(e.id, []);
    for (const m of allMarks) { const arr = byEnrollment.get(m.enrollmentId) ?? []; arr.push(m); byEnrollment.set(m.enrollmentId, arr); }

    for (const [enrollmentId, enrollmentMarks] of byEnrollment) {
      const markMap = new Map(enrollmentMarks.map((m) => [m.examSubjectId, m]));
      const subjectMarks = esList.map((es) => {
        const m = markMap.get(es.id);
        return { marksObtained: m?.marksObtained ?? null, fullMarks: es.fullMarks, passMarks: es.passMarks, isOptional: es.isOptional, countsInTotal: es.countsInTotal, markStatus: m?.markStatus ?? "pending" };
      });
      const subResults = calculateSubjectResults(subjectMarks, gradeBands);
      const overall = calculateOverallResult(subResults, subjectMarks, gradeBands, ec.overallPassPercent ? Number(ec.overallPassPercent) : undefined);

      const [resultRow] = await tx.insert(examResults).values({
        examClassId: input.examClassId, enrollmentId, totalMarks: overall.totalMarks, totalFullMarks: overall.totalFullMarks,
        percentage: overall.percentage.toFixed(2), gpa: overall.gpa?.toFixed(2) ?? null, gradeLabel: overall.gradeLabel,
        resultStatus: overall.resultStatus, failedSubjectCount: overall.failedSubjectCount, isPublished: false,
      }).onConflictDoUpdate({ target: [examResults.examClassId, examResults.enrollmentId], set: {
        totalMarks: overall.totalMarks, totalFullMarks: overall.totalFullMarks, percentage: overall.percentage.toFixed(2),
        gpa: overall.gpa?.toFixed(2) ?? null, gradeLabel: overall.gradeLabel, resultStatus: overall.resultStatus,
        failedSubjectCount: overall.failedSubjectCount, calcVersion: sql`${examResults.calcVersion} + 1`, calculatedAt: new Date(),
      }}).returning({ id: examResults.id });
      // On recalculation the row already exists and keeps its original id, so use the id the database returns.
      const resultId = resultRow.id;

      for (let i = 0; i < esList.length; i++) {
        const sr = subResults[i];
        await tx.insert(examResultSubjects).values({
          examResultId: resultId, examSubjectId: esList[i].id, markStatus: subjectMarks[i].markStatus,
          marksObtained: sr.marksObtained, fullMarks: sr.fullMarks, gradeLabel: sr.gradeLabel,
          gradePoint: sr.gradePoint?.toFixed(2) ?? null, isPass: sr.isPass,
        }).onConflictDoUpdate({ target: [examResultSubjects.examResultId, examResultSubjects.examSubjectId], set: {
          markStatus: subjectMarks[i].markStatus, marksObtained: sr.marksObtained, fullMarks: sr.fullMarks,
          gradeLabel: sr.gradeLabel, gradePoint: sr.gradePoint?.toFixed(2) ?? null, isPass: sr.isPass,
        }});
      }
    }

    const allResults = await tx
      .select({ id: examResults.id, percentage: examResults.percentage, sectionId: studentEnrollments.sectionId })
      .from(examResults)
      .innerJoin(studentEnrollments, eq(studentEnrollments.id, examResults.enrollmentId))
      .where(eq(examResults.examClassId, input.examClassId));
    const positions = assignPositions(allResults.map((r) => ({ id: r.id, percentage: Number(r.percentage), sectionId: r.sectionId })));
    for (const [id, pos] of positions) {
      await tx.update(examResults).set({ positionInClass: pos.classPos, positionInSection: pos.sectionPos }).where(eq(examResults.id, id));
    }

    await audit({ action: "results.calculate", module: "exams", recordType: "exam_results", summary: `Calculated results for ${byEnrollment.size} students` });
    refresh();
    return { count: byEnrollment.size };
  },
});
