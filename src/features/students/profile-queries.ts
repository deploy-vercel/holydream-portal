import "server-only";
import { and, asc, desc, eq, ne } from "drizzle-orm";
import { db } from "@/db/client";
import {
  academicSessions,
  classes,
  examClasses,
  examResults,
  examinations,
  feeHeads,
  sections,
  studentEnrollments,
  studentFees,
} from "@/db/schema";

/**
 * Extra reads for the student profile tabs. Every function takes a student id
 * that the caller has ALREADY proven the viewer may see (getStudentForView).
 */

/** True when the teacher is the class teacher of the section (the only teachers who may open report cards). */
export async function isClassTeacherOf(teacherId: string, sectionId: string): Promise<boolean> {
  const [row] = await db
    .select({ id: sections.id })
    .from(sections)
    .where(and(eq(sections.id, sectionId), eq(sections.classTeacherId, teacherId)))
    .limit(1);
  return !!row;
}

export interface ResultScope {
  /** Students only ever see published results. */
  publishedOnly: boolean;
  /** Teachers only see the enrollment they are class teacher of. */
  enrollmentId?: string;
}

export async function studentResultHistory(studentId: string, scope: ResultScope) {
  const rows = await db
    .select({
      examClassId: examClasses.id,
      resultId: examResults.id,
      examName: examinations.name,
      examType: examinations.examType,
      startDate: examinations.startDate,
      sessionName: academicSessions.name,
      className: classes.name,
      sectionName: sections.name,
      totalMarks: examResults.totalMarks,
      totalFullMarks: examResults.totalFullMarks,
      percentage: examResults.percentage,
      gpa: examResults.gpa,
      gradeLabel: examResults.gradeLabel,
      resultStatus: examResults.resultStatus,
      failedSubjects: examResults.failedSubjectCount,
      position: examResults.positionInSection,
      isPublished: examResults.isPublished,
    })
    .from(examResults)
    .innerJoin(examClasses, eq(examClasses.id, examResults.examClassId))
    .innerJoin(examinations, eq(examinations.id, examClasses.examinationId))
    .innerJoin(academicSessions, eq(academicSessions.id, examinations.sessionId))
    .innerJoin(classes, eq(classes.id, examClasses.classId))
    .innerJoin(studentEnrollments, eq(studentEnrollments.id, examResults.enrollmentId))
    .innerJoin(sections, eq(sections.id, studentEnrollments.sectionId))
    .where(
      and(
        eq(studentEnrollments.studentId, studentId),
        scope.publishedOnly ? eq(examResults.isPublished, true) : undefined,
        scope.enrollmentId ? eq(studentEnrollments.id, scope.enrollmentId) : undefined,
      ),
    )
    .orderBy(desc(examinations.startDate), desc(examResults.calculatedAt));
  return rows.map((r) => ({
    ...r,
    percentage: Number(r.percentage),
    gpa: r.gpa === null ? null : Number(r.gpa),
  }));
}

export type StudentResultRow = Awaited<ReturnType<typeof studentResultHistory>>[number];

/** Every fee item of the student, newest due date first, with the session it belongs to. */
export async function studentFeeLedger(studentId: string) {
  return db
    .select({
      id: studentFees.id,
      title: studentFees.title,
      feeHeadName: feeHeads.name,
      sessionName: academicSessions.name,
      periodMonth: studentFees.periodMonth,
      baseAmount: studentFees.baseAmount,
      discountAmount: studentFees.discountAmount,
      netAmount: studentFees.netAmount,
      paidAmount: studentFees.paidAmount,
      dueDate: studentFees.dueDate,
      status: studentFees.status,
    })
    .from(studentFees)
    .innerJoin(feeHeads, eq(feeHeads.id, studentFees.feeHeadId))
    .innerJoin(studentEnrollments, eq(studentEnrollments.id, studentFees.enrollmentId))
    .innerJoin(academicSessions, eq(academicSessions.id, studentEnrollments.sessionId))
    .where(and(eq(studentEnrollments.studentId, studentId), ne(studentFees.status, "cancelled")))
    .orderBy(desc(studentFees.dueDate), asc(feeHeads.sortOrder));
}

export type FeeLedgerRow = Awaited<ReturnType<typeof studentFeeLedger>>[number];
