/**
 * Plain, serialisable shapes shared by the timetable queries, the section tab and
 * the read-only teacher/student pages. No server-only imports.
 */

export interface TimetablePeriod {
  id: string;
  name: string;
  kind: string;
  /** "HH:MM" */
  startTime: string;
  endTime: string;
  isActive: boolean;
}

export interface TimetableEntry {
  id: string;
  sectionId: string;
  sectionName: string;
  className: string;
  dayOfWeek: number;
  periodId: string;
  subjectId: string;
  subjectName: string;
  subjectCode: string;
  teacherId: string;
  teacherName: string;
  room: string | null;
}

export interface TimetableSubject {
  subjectId: string;
  name: string;
  code: string;
  /** Teacher assigned to this subject in the section, when there is one. It pre-selects the teacher in the lesson form. */
  teacherId: string | null;
  teacherName: string | null;
}

/** Periods worth showing: the active ones, plus any inactive period that still carries a lesson. */
export function gridPeriods(periods: TimetablePeriod[], entries: Pick<TimetableEntry, "periodId">[]): TimetablePeriod[] {
  const used = new Set(entries.map((e) => e.periodId));
  return periods.filter((p) => p.isActive || used.has(p.id));
}

export interface TimetableTeacher {
  id: string;
  name: string;
}

/** A slot a teacher already teaches in another section of the same session. */
export interface BusySlot {
  teacherId: string;
  dayOfWeek: number;
  periodId: string;
  /** "Class 6 B" */
  where: string;
}

/** Stable accent for a subject, so the same subject always has the same colour. */
const ACCENTS = [
  "border-sky-500/30 bg-sky-500/10 text-sky-800 dark:text-sky-200",
  "border-violet-500/30 bg-violet-500/10 text-violet-800 dark:text-violet-200",
  "border-emerald-500/30 bg-emerald-500/10 text-emerald-800 dark:text-emerald-200",
  "border-amber-500/30 bg-amber-500/10 text-amber-900 dark:text-amber-200",
  "border-rose-500/30 bg-rose-500/10 text-rose-800 dark:text-rose-200",
  "border-cyan-500/30 bg-cyan-500/10 text-cyan-800 dark:text-cyan-200",
  "border-fuchsia-500/30 bg-fuchsia-500/10 text-fuchsia-800 dark:text-fuchsia-200",
  "border-indigo-500/30 bg-indigo-500/10 text-indigo-800 dark:text-indigo-200",
] as const;

export function subjectAccent(key: string): string {
  let hash = 0;
  for (let i = 0; i < key.length; i++) hash = (hash * 31 + key.charCodeAt(i)) >>> 0;
  return ACCENTS[hash % ACCENTS.length];
}
