import "server-only";
import { and, asc, eq, isNull, sql } from "drizzle-orm";
import { db } from "@/db/client";
import {
  classSubjects,
  sections,
  studentAttendance,
  studentEnrollments,
  students,
  subjects,
  teacherAssignments,
  teachers,
} from "@/db/schema";
import {
  emptyStats,
  type ClassDetail,
  type ClassOverviewRow,
  type ClassOverviewTotals,
  type SectionStats,
} from "./class-types";
import { listClasses, listSessions } from "./queries";

type Session = Awaited<ReturnType<typeof listSessions>>[number];

/** The requested session, else the current one, else the most recent. */
export function pickSession(all: Session[], requested?: string): Session | null {
  return all.find((s) => s.id === requested) ?? all.find((s) => s.isCurrent) ?? all[0] ?? null;
}

/** Enrolment, gender split and today's attendance for every section in a session. */
async function loadSectionStats(sessionId: string, today: string): Promise<Map<string, SectionStats>> {
  const [enrolled, attendance] = await Promise.all([
    db
      .select({
        sectionId: studentEnrollments.sectionId,
        total: sql<number>`count(*)::int`,
        male: sql<number>`(count(*) filter (where ${students.gender} = 'male'))::int`,
        female: sql<number>`(count(*) filter (where ${students.gender} = 'female'))::int`,
      })
      .from(studentEnrollments)
      .innerJoin(students, eq(students.id, studentEnrollments.studentId))
      .where(
        and(
          eq(studentEnrollments.sessionId, sessionId),
          eq(studentEnrollments.status, "active"),
          isNull(students.deletedAt),
        ),
      )
      .groupBy(studentEnrollments.sectionId),
    db
      .select({
        sectionId: studentEnrollments.sectionId,
        status: studentAttendance.status,
        total: sql<number>`count(*)::int`,
      })
      .from(studentAttendance)
      .innerJoin(studentEnrollments, eq(studentEnrollments.id, studentAttendance.enrollmentId))
      .where(
        and(
          eq(studentAttendance.attendanceDate, today),
          eq(studentEnrollments.sessionId, sessionId),
          eq(studentEnrollments.status, "active"),
        ),
      )
      .groupBy(studentEnrollments.sectionId, studentAttendance.status),
  ]);

  const map = new Map<string, SectionStats>();
  const entry = (id: string) => {
    let s = map.get(id);
    if (!s) {
      s = emptyStats();
      map.set(id, s);
    }
    return s;
  };
  for (const r of enrolled) {
    const s = entry(r.sectionId);
    s.enrolled = r.total;
    s.male = r.male;
    s.female = r.female;
  }
  for (const r of attendance) {
    const s = entry(r.sectionId);
    if (r.status === "present") s.present = r.total;
    else if (r.status === "absent") s.absent = r.total;
    else if (r.status === "late") s.late = r.total;
    else if (r.status === "leave") s.leave = r.total;
  }
  return map;
}

function addStats(into: SectionStats, from: SectionStats) {
  into.enrolled += from.enrolled;
  into.male += from.male;
  into.female += from.female;
  into.present += from.present;
  into.absent += from.absent;
  into.late += from.late;
  into.leave += from.leave;
}

/** One summary row per class for the classes dashboard. */
export async function classOverview(
  sessionId: string,
  today: string,
): Promise<{ rows: ClassOverviewRow[]; totals: ClassOverviewTotals }> {
  const [classRows, sectionRows, stats, subjectRows, assignmentRows] = await Promise.all([
    listClasses(),
    db
      .select({
        id: sections.id,
        classId: sections.classId,
        name: sections.name,
        capacity: sections.capacity,
        classTeacherId: sections.classTeacherId,
      })
      .from(sections)
      .where(eq(sections.sessionId, sessionId))
      .orderBy(asc(sections.name)),
    loadSectionStats(sessionId, today),
    db
      .select({
        classId: classSubjects.classId,
        subjectId: classSubjects.subjectId,
        isOptional: classSubjects.isOptional,
      })
      .from(classSubjects)
      .where(eq(classSubjects.sessionId, sessionId)),
    db
      .select({
        teacherId: teacherAssignments.teacherId,
        classId: sections.classId,
      })
      .from(teacherAssignments)
      .innerJoin(sections, eq(sections.id, teacherAssignments.sectionId))
      .where(eq(teacherAssignments.sessionId, sessionId)),
  ]);

  const allTeachers = new Set<string>();
  const allSubjects = new Set<string>();
  const totalStats = emptyStats();
  let totalSections = 0;

  const rows: ClassOverviewRow[] = classRows.map((c) => {
    const secs = sectionRows.filter((s) => s.classId === c.id);
    const subs = subjectRows.filter((s) => s.classId === c.id);
    const assigns = assignmentRows.filter((a) => a.classId === c.id);

    const classStats = emptyStats();
    for (const s of secs) {
      const st = stats.get(s.id);
      if (st) addStats(classStats, st);
    }

    const teacherIds = new Set<string>(assigns.map((a) => a.teacherId));
    for (const s of secs) if (s.classTeacherId) teacherIds.add(s.classTeacherId);
    teacherIds.forEach((t) => allTeachers.add(t));
    subs.forEach((s) => allSubjects.add(s.subjectId));

    addStats(totalStats, classStats);
    totalSections += secs.length;

    return {
      id: c.id,
      name: c.name,
      code: c.code,
      levelOrder: c.levelOrder,
      isActive: c.isActive,
      promotesToClassId: c.promotesToClassId,
      promotesToName: c.promotesToName,
      sectionNames: secs.map((s) => s.name),
      sectionCount: secs.length,
      sectionsWithoutTeacher: secs.filter((s) => !s.classTeacherId).length,
      subjectCount: subs.length,
      optionalSubjectCount: subs.filter((s) => s.isOptional).length,
      teacherCount: teacherIds.size,
      assignmentsDone: assigns.length,
      assignmentsNeeded: secs.length * subs.length,
      capacity:
        secs.length > 0 && secs.every((s) => s.capacity !== null)
          ? secs.reduce((sum, s) => sum + (s.capacity ?? 0), 0)
          : null,
      stats: classStats,
    };
  });

  return {
    rows,
    totals: {
      activeClasses: rows.filter((r) => r.isActive).length,
      totalClasses: rows.length,
      sections: totalSections,
      subjects: allSubjects.size,
      teachers: allTeachers.size,
      stats: totalStats,
    },
  };
}

/** Sections (with live numbers) and subjects (with the teacher per section) for one class. */
export async function classDetail(classId: string, sessionId: string, today: string): Promise<ClassDetail> {
  const [sectionRows, stats, subjectRows, assignmentRows] = await Promise.all([
    db
      .select({
        id: sections.id,
        name: sections.name,
        capacity: sections.capacity,
        room: sections.room,
        classTeacherId: sections.classTeacherId,
        classTeacherName: teachers.fullName,
        classTeacherPhotoId: teachers.photoFileId,
      })
      .from(sections)
      .leftJoin(teachers, eq(teachers.id, sections.classTeacherId))
      .where(and(eq(sections.classId, classId), eq(sections.sessionId, sessionId)))
      .orderBy(asc(sections.name)),
    loadSectionStats(sessionId, today),
    db
      .select({
        id: classSubjects.id,
        subjectId: classSubjects.subjectId,
        name: subjects.name,
        code: subjects.code,
        subjectType: subjects.subjectType,
        isOptional: classSubjects.isOptional,
        fullMarks: classSubjects.fullMarks,
        passMarks: classSubjects.passMarks,
        countsInTotal: classSubjects.countsInTotal,
        sortOrder: classSubjects.sortOrder,
      })
      .from(classSubjects)
      .innerJoin(subjects, eq(subjects.id, classSubjects.subjectId))
      .where(and(eq(classSubjects.classId, classId), eq(classSubjects.sessionId, sessionId)))
      .orderBy(asc(classSubjects.sortOrder), asc(subjects.name)),
    db
      .select({
        id: teacherAssignments.id,
        sectionId: teacherAssignments.sectionId,
        subjectId: teacherAssignments.subjectId,
        teacherId: teacherAssignments.teacherId,
        teacherName: teachers.fullName,
        teacherPhotoId: teachers.photoFileId,
      })
      .from(teacherAssignments)
      .innerJoin(sections, eq(sections.id, teacherAssignments.sectionId))
      .innerJoin(teachers, eq(teachers.id, teacherAssignments.teacherId))
      .where(and(eq(sections.classId, classId), eq(teacherAssignments.sessionId, sessionId))),
  ]);

  const subjectIds = new Set(subjectRows.map((s) => s.subjectId));
  const assignedPerSection = new Map<string, number>();
  for (const a of assignmentRows) {
    if (!subjectIds.has(a.subjectId)) continue;
    assignedPerSection.set(a.sectionId, (assignedPerSection.get(a.sectionId) ?? 0) + 1);
  }

  return {
    sections: sectionRows.map((s) => ({
      ...s,
      stats: stats.get(s.id) ?? emptyStats(),
      assignedSubjects: assignedPerSection.get(s.id) ?? 0,
    })),
    subjects: subjectRows.map((subject) => {
      const bySection: ClassDetail["subjects"][number]["teachers"] = {};
      for (const a of assignmentRows) {
        if (a.subjectId === subject.subjectId) {
          bySection[a.sectionId] = { assignmentId: a.id, teacherId: a.teacherId, teacherName: a.teacherName, teacherPhotoId: a.teacherPhotoId };
        }
      }
      return { ...subject, teachers: bySection };
    }),
  };
}
