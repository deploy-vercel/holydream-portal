import "server-only";
import { and, asc, desc, eq, inArray, or, sql } from "drizzle-orm";
import { db } from "@/db/client";
import { academicSessions, classes, examClasses, examinations, examSubjects, gradingScales, grades, marks, sections, studentEnrollments, students, subjects, teacherAssignments } from "@/db/schema";
import { getTeacherByUserId } from "@/features/dashboard/teacher-queries";
import { getCurrentSession } from "@/lib/school";
import { countStatuses, emptyStatusCounts, type StatusCounts } from "./exam-meta";
import type { GradeBand } from "./grading";

/* ------------------------------------------------------------------ */
/* Grading Scales                                                     */
/* ------------------------------------------------------------------ */

export async function listGradingScales() {
  return db.select().from(gradingScales).orderBy(asc(gradingScales.name));
}

export async function getGradingScaleWithBands(id: string) {
  const [scale] = await db.select().from(gradingScales).where(eq(gradingScales.id, id)).limit(1);
  if (!scale) return null;
  const bands = await db.select().from(grades).where(eq(grades.gradingScaleId, id)).orderBy(asc(grades.sortOrder));
  return { ...scale, bands };
}

/** Every scale with its bands (highest first) and how many exam classes use it. */
export async function listGradingScalesWithBands() {
  const [scales, bands, usage] = await Promise.all([
    db.select().from(gradingScales).orderBy(desc(gradingScales.isDefault), asc(gradingScales.name)),
    db.select().from(grades).orderBy(asc(grades.sortOrder)),
    db.select({ scaleId: examClasses.gradingScaleId, n: sql<number>`count(*)::int` }).from(examClasses).groupBy(examClasses.gradingScaleId),
  ]);
  const used = new Map(usage.map((u) => [u.scaleId, u.n]));
  return scales.map((s) => ({
    ...s,
    bands: bands.filter((b) => b.gradingScaleId === s.id),
    usedBy: used.get(s.id) ?? 0,
  }));
}

/* ------------------------------------------------------------------ */
/* Examinations                                                       */
/* ------------------------------------------------------------------ */

export async function listExams(sessionId?: string) {
  const rows = await db
    .select({ id: examinations.id, sessionId: examinations.sessionId, sessionName: academicSessions.name, name: examinations.name, examType: examinations.examType, startDate: examinations.startDate, endDate: examinations.endDate, resultWeight: examinations.resultWeight, isActive: examinations.isActive })
    .from(examinations)
    .innerJoin(academicSessions, eq(academicSessions.id, examinations.sessionId))
    .where(sessionId ? eq(examinations.sessionId, sessionId) : undefined)
    .orderBy(desc(examinations.startDate), asc(examinations.name));
  if (rows.length === 0) return [];

  // How far along each exam is: one count per class status.
  const classRows = await db
    .select({ examinationId: examClasses.examinationId, classId: examClasses.classId, status: examClasses.status })
    .from(examClasses)
    .where(inArray(examClasses.examinationId, rows.map((r) => r.id)));
  const byExam = new Map<string, { classId: string; status: string }[]>();
  for (const c of classRows) byExam.set(c.examinationId, [...(byExam.get(c.examinationId) ?? []), { classId: c.classId, status: c.status }]);

  return rows.map((r) => {
    const own = byExam.get(r.id) ?? [];
    const statusCounts: StatusCounts = own.length ? countStatuses(own.map((c) => c.status)) : emptyStatusCounts();
    return { ...r, classCount: own.length, classIds: own.map((c) => c.classId), statusCounts };
  });
}

export async function getExam(id: string) {
  const [row] = await db
    .select({ id: examinations.id, sessionId: examinations.sessionId, sessionName: academicSessions.name, name: examinations.name, examType: examinations.examType, startDate: examinations.startDate, endDate: examinations.endDate, resultWeight: examinations.resultWeight, isActive: examinations.isActive })
    .from(examinations)
    .innerJoin(academicSessions, eq(academicSessions.id, examinations.sessionId))
    .where(eq(examinations.id, id))
    .limit(1);
  return row ?? null;
}

/* ------------------------------------------------------------------ */
/* Exam Classes                                                       */
/* ------------------------------------------------------------------ */

/** Correlated counts that describe how complete an exam class is. */
function progressColumns() {
  return {
    studentCount: sql<number>`(select count(*)::int from student_enrollments se where se.class_id = ${examClasses.classId} and se.session_id = ${examinations.sessionId} and se.status = 'active')`,
    subjectCount: sql<number>`(select count(*)::int from exam_subjects es where es.exam_class_id = ${examClasses.id})`,
    enteredCount: sql<number>`(select count(*)::int from marks m join exam_subjects es on es.id = m.exam_subject_id join student_enrollments se on se.id = m.enrollment_id where es.exam_class_id = ${examClasses.id} and se.status = 'active' and m.mark_status <> 'pending')`,
    resultCount: sql<number>`(select count(*)::int from exam_results r where r.exam_class_id = ${examClasses.id})`,
    passCount: sql<number>`(select count(*)::int from exam_results r where r.exam_class_id = ${examClasses.id} and r.result_status = 'pass')`,
    avgPercent: sql<string | null>`(select round(avg(r.percentage), 1)::text from exam_results r where r.exam_class_id = ${examClasses.id})`,
  };
}

export async function listExamClasses(examinationId: string) {
  return db
    .select({ id: examClasses.id, examinationId: examClasses.examinationId, classId: examClasses.classId, className: classes.name, gradingScaleId: examClasses.gradingScaleId, gradingScaleName: gradingScales.name, overallPassPercent: examClasses.overallPassPercent, status: examClasses.status, requireApproval: examClasses.requireApproval, publishedAt: examClasses.publishedAt, ...progressColumns() })
    .from(examClasses)
    .innerJoin(examinations, eq(examinations.id, examClasses.examinationId))
    .innerJoin(classes, eq(classes.id, examClasses.classId))
    .innerJoin(gradingScales, eq(gradingScales.id, examClasses.gradingScaleId))
    .where(eq(examClasses.examinationId, examinationId))
    .orderBy(asc(classes.levelOrder));
}

export async function getExamClass(id: string) {
  const [row] = await db.select().from(examClasses).where(eq(examClasses.id, id)).limit(1);
  return row ?? null;
}

/* ------------------------------------------------------------------ */
/* Exam Subjects                                                      */
/* ------------------------------------------------------------------ */

export async function listExamSubjects(examClassId: string) {
  return db
    .select({ id: examSubjects.id, examClassId: examSubjects.examClassId, subjectId: examSubjects.subjectId, subjectName: subjects.name, fullMarks: examSubjects.fullMarks, passMarks: examSubjects.passMarks, examDate: examSubjects.examDate, isOptional: examSubjects.isOptional, countsInTotal: examSubjects.countsInTotal, sortOrder: examSubjects.sortOrder })
    .from(examSubjects)
    .innerJoin(subjects, eq(subjects.id, examSubjects.subjectId))
    .where(eq(examSubjects.examClassId, examClassId))
    .orderBy(asc(examSubjects.sortOrder));
}

/**
 * Exam classes open for marks entry that this user may work on.
 * Admins see all; teachers see exams for classes where they are the class
 * teacher or have a subject assignment (current session only).
 */
export async function listMarksEntryExamClasses(user: { id: string; role: string }) {
  const session = await getCurrentSession();
  if (!session) return [];

  let classFilter;
  if (user.role !== "admin") {
    const teacher = await getTeacherByUserId(user.id);
    if (!teacher) return [];
    const asClassTeacher = db.select({ id: sections.classId }).from(sections)
      .where(and(eq(sections.sessionId, session.id), eq(sections.classTeacherId, teacher.id)));
    const asSubjectTeacher = db.select({ id: sections.classId }).from(teacherAssignments)
      .innerJoin(sections, eq(sections.id, teacherAssignments.sectionId))
      .where(and(eq(teacherAssignments.sessionId, session.id), eq(teacherAssignments.teacherId, teacher.id)));
    classFilter = or(inArray(examClasses.classId, asClassTeacher), inArray(examClasses.classId, asSubjectTeacher));
  }

  return db
    .select({ id: examClasses.id, examName: examinations.name, examType: examinations.examType, className: classes.name, status: examClasses.status, startDate: examinations.startDate, endDate: examinations.endDate, ...progressColumns() })
    .from(examClasses)
    .innerJoin(examinations, eq(examinations.id, examClasses.examinationId))
    .innerJoin(classes, eq(classes.id, examClasses.classId))
    .where(and(eq(examinations.sessionId, session.id), eq(examClasses.status, "marks_entry"), classFilter))
    .orderBy(desc(examinations.startDate), asc(classes.levelOrder));
}

/* ------------------------------------------------------------------ */
/* Marks Grid (students in an exam class with their marks)            */
/* ------------------------------------------------------------------ */

/**
 * Marks access rules:
 *  - admin: view and edit everything.
 *  - class teacher of a section: view ALL subjects of that section's students,
 *    edit only the subjects they are assigned to teach in that section.
 *  - subject teacher of a section: view and edit only their assigned subjects
 *    for that section's students.
 */
export interface MarksAccess {
  isAdmin: boolean;
  classTeacherSections: Set<string>;
  /** `${sectionId}|${subjectId}` */
  assignments: Set<string>;
}

export async function getMarksAccess(user: { id: string; role: string }, sessionId: string): Promise<MarksAccess> {
  if (user.role === "admin") return { isAdmin: true, classTeacherSections: new Set(), assignments: new Set() };
  const teacher = await getTeacherByUserId(user.id);
  if (!teacher) return { isAdmin: false, classTeacherSections: new Set(), assignments: new Set() };
  const [ct, asg] = await Promise.all([
    db.select({ id: sections.id }).from(sections).where(and(eq(sections.sessionId, sessionId), eq(sections.classTeacherId, teacher.id))),
    db.select({ sectionId: teacherAssignments.sectionId, subjectId: teacherAssignments.subjectId }).from(teacherAssignments).where(and(eq(teacherAssignments.sessionId, sessionId), eq(teacherAssignments.teacherId, teacher.id))),
  ]);
  return {
    isAdmin: false,
    classTeacherSections: new Set(ct.map((r) => r.id)),
    assignments: new Set(asg.map((r) => `${r.sectionId}|${r.subjectId}`)),
  };
}

export function canViewMarks(a: MarksAccess, sectionId: string, subjectId: string) {
  return a.isAdmin || a.classTeacherSections.has(sectionId) || a.assignments.has(`${sectionId}|${subjectId}`);
}

export function canEditMarks(a: MarksAccess, sectionId: string, subjectId: string) {
  return a.isAdmin || a.assignments.has(`${sectionId}|${subjectId}`);
}

/**
 * Everything the marks grid needs, or null when the exam class does not exist.
 * Students are limited to the exam's own session, so a class that was promoted
 * never shows last year's enrolments.
 */
export async function marksGridData(examClassId: string, user: { id: string; role: string }) {
  const ec = await getExamClass(examClassId);
  if (!ec) return null;
  const exam = await getExam(ec.examinationId);
  if (!exam) return null;
  const [access, className, scaleBands] = await Promise.all([
    getMarksAccess(user, exam.sessionId),
    db.select({ name: classes.name }).from(classes).where(eq(classes.id, ec.classId)).limit(1).then((r) => r[0]?.name ?? ""),
    db.select().from(grades).where(eq(grades.gradingScaleId, ec.gradingScaleId)).orderBy(asc(grades.sortOrder)),
  ]);
  const bands: GradeBand[] = scaleBands.map((b) => ({ gradeLabel: b.gradeLabel, minPercent: b.minPercent, maxPercent: b.maxPercent, gradePoint: b.gradePoint ?? "0", isFail: b.isFail }));

  const allExamSubjs = await listExamSubjects(examClassId);
  const enrollmentsAll = await db
    .select({ enrollmentId: studentEnrollments.id, studentId: students.id, fullName: students.fullName, studentCode: students.studentCode, rollNo: studentEnrollments.rollNo, sectionId: sections.id, sectionName: sections.name })
    .from(studentEnrollments)
    .innerJoin(students, eq(students.id, studentEnrollments.studentId))
    .innerJoin(sections, eq(sections.id, studentEnrollments.sectionId))
    .where(and(eq(studentEnrollments.classId, ec.classId), eq(studentEnrollments.sessionId, exam.sessionId), eq(studentEnrollments.status, "active")))
    .orderBy(asc(sections.name), asc(studentEnrollments.rollNo));

  // Keep only subjects/students this user may see; per-cell edit rights below.
  const examSubjs = allExamSubjs.filter((s) => enrollmentsAll.some((e) => canViewMarks(access, e.sectionId, s.subjectId)));
  const enrollments = enrollmentsAll.filter((e) => allExamSubjs.some((s) => canViewMarks(access, e.sectionId, s.subjectId)));

  const allMarks = examSubjs.length
    ? await db
        .select({ id: marks.id, examSubjectId: marks.examSubjectId, enrollmentId: marks.enrollmentId, markStatus: marks.markStatus, marksObtained: marks.marksObtained, isLocked: marks.isLocked })
        .from(marks)
        .where(inArray(marks.examSubjectId, examSubjs.map((s) => s.id)))
    : [];

  const markMap = new Map<string, typeof allMarks[number]>();
  for (const m of allMarks) markMap.set(`${m.examSubjectId}|${m.enrollmentId}`, m);

  return {
    examClass: ec,
    examName: exam.name,
    examType: exam.examType,
    className,
    /** Marks can only be saved while the class is open for entry. */
    isOpen: ec.status === "marks_entry",
    bands,
    subjects: examSubjs,
    students: enrollments.map((e) => ({
      ...e,
      marks: examSubjs.map((es) => (canViewMarks(access, e.sectionId, es.subjectId) ? markMap.get(`${es.id}|${e.enrollmentId}`) ?? null : null)),
      viewable: examSubjs.map((es) => canViewMarks(access, e.sectionId, es.subjectId)),
      editable: examSubjs.map((es) => canEditMarks(access, e.sectionId, es.subjectId)),
    })),
  };
}
