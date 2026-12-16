/**
 * Plain, serialisable shapes shared by the class overview, the class detail page
 * and their client components. No server-only imports so both sides can use them.
 */

export interface SectionStats {
  enrolled: number;
  male: number;
  female: number;
  present: number;
  absent: number;
  late: number;
  leave: number;
}

export function emptyStats(): SectionStats {
  return { enrolled: 0, male: 0, female: 0, present: 0, absent: 0, late: 0, leave: 0 };
}

/** Students whose attendance was recorded today. */
export function markedCount(s: Pick<SectionStats, "present" | "absent" | "late" | "leave">): number {
  return s.present + s.absent + s.late + s.leave;
}

/** Share of marked students who are in school (present or late), 0-100, or null when nothing is marked. */
export function presentRate(s: Pick<SectionStats, "present" | "absent" | "late" | "leave">): number | null {
  const marked = markedCount(s);
  if (marked === 0) return null;
  return Math.round(((s.present + s.late) / marked) * 100);
}

export interface ClassOverviewRow {
  id: string;
  name: string;
  code: string;
  levelOrder: number;
  isActive: boolean;
  promotesToClassId: string | null;
  promotesToName: string | null;
  sectionNames: string[];
  sectionCount: number;
  sectionsWithoutTeacher: number;
  subjectCount: number;
  optionalSubjectCount: number;
  teacherCount: number;
  assignmentsDone: number;
  assignmentsNeeded: number;
  /** Total seats, or null when at least one section has no capacity limit. */
  capacity: number | null;
  stats: SectionStats;
}

export interface ClassOverviewTotals {
  activeClasses: number;
  totalClasses: number;
  sections: number;
  subjects: number;
  teachers: number;
  stats: SectionStats;
}

export interface SectionCardData {
  id: string;
  name: string;
  capacity: number | null;
  room: string | null;
  classTeacherId: string | null;
  classTeacherName: string | null;
  classTeacherPhotoId: string | null;
  stats: SectionStats;
  assignedSubjects: number;
}

export interface SubjectTeacher {
  assignmentId: string;
  teacherId: string;
  teacherName: string;
  teacherPhotoId: string | null;
}

export interface ClassSubjectCardData {
  id: string;
  subjectId: string;
  name: string;
  code: string;
  subjectType: string;
  isOptional: boolean;
  fullMarks: string;
  passMarks: string;
  countsInTotal: boolean;
  sortOrder: number;
  /** Assigned teacher per section id. */
  teachers: Record<string, SubjectTeacher>;
}

export interface ClassDetail {
  sections: SectionCardData[];
  subjects: ClassSubjectCardData[];
}
