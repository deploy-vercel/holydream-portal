import "server-only";
import { and, asc, desc, eq, sql } from "drizzle-orm";
import { db } from "@/db/client";
import { classes, leaveRequests, sections, studentEnrollments, subjects, teacherAssignments } from "@/db/schema";
import { getCurrentSession } from "@/lib/school";

/**
 * Extra reads for the teacher profile tabs. The caller has ALREADY proven the
 * viewer may see this teacher (getTeacherForView): Admin, or the teacher themself.
 */

export interface TeachingSection {
  sectionId: string;
  classId: string;
  className: string;
  sectionName: string;
  room: string | null;
  students: number;
  isClassTeacher: boolean;
  subjects: string[];
}

const activeCount = sql<number>`(select count(*)::int from ${studentEnrollments} e where e.section_id = ${sections.id} and e.status = 'active')`;

/** Every section the teacher covers this session: as class teacher, as subject teacher, or both, one row per section. */
export async function teachingSections(teacherId: string): Promise<{ session: { id: string; name: string } | null; rows: TeachingSection[] }> {
  const session = await getCurrentSession();
  if (!session) return { session: null, rows: [] };

  const [asClassTeacher, assignments] = await Promise.all([
    db
      .select({ sectionId: sections.id, classId: sections.classId, className: classes.name, sectionName: sections.name, room: sections.room, students: activeCount })
      .from(sections)
      .innerJoin(classes, eq(classes.id, sections.classId))
      .where(and(eq(sections.sessionId, session.id), eq(sections.classTeacherId, teacherId)))
      .orderBy(asc(classes.levelOrder), asc(sections.name)),
    db
      .select({
        sectionId: sections.id,
        classId: sections.classId,
        className: classes.name,
        sectionName: sections.name,
        room: sections.room,
        students: activeCount,
        subject: subjects.name,
      })
      .from(teacherAssignments)
      .innerJoin(sections, eq(sections.id, teacherAssignments.sectionId))
      .innerJoin(classes, eq(classes.id, sections.classId))
      .innerJoin(subjects, eq(subjects.id, teacherAssignments.subjectId))
      .where(and(eq(teacherAssignments.sessionId, session.id), eq(teacherAssignments.teacherId, teacherId)))
      .orderBy(asc(classes.levelOrder), asc(sections.name), asc(subjects.name)),
  ]);

  const bySection = new Map<string, TeachingSection>();
  for (const s of asClassTeacher) bySection.set(s.sectionId, { ...s, isClassTeacher: true, subjects: [] });
  for (const a of assignments) {
    const row = bySection.get(a.sectionId) ?? {
      sectionId: a.sectionId,
      classId: a.classId,
      className: a.className,
      sectionName: a.sectionName,
      room: a.room,
      students: a.students,
      isClassTeacher: false,
      subjects: [],
    };
    row.subjects.push(a.subject);
    bySection.set(a.sectionId, row);
  }
  return { session: { id: session.id, name: session.name }, rows: [...bySection.values()] };
}

/** All leave requests of one teacher, newest first. */
export async function teacherLeaveHistory(teacherId: string) {
  return db
    .select({
      id: leaveRequests.id,
      leaveType: leaveRequests.leaveType,
      fromDate: leaveRequests.fromDate,
      toDate: leaveRequests.toDate,
      reason: leaveRequests.reason,
      status: leaveRequests.status,
      decisionNote: leaveRequests.decisionNote,
      decidedAt: leaveRequests.decidedAt,
    })
    .from(leaveRequests)
    .where(eq(leaveRequests.teacherId, teacherId))
    .orderBy(desc(leaveRequests.fromDate));
}

export type LeaveRow = Awaited<ReturnType<typeof teacherLeaveHistory>>[number];
