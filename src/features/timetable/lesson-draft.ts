import type { TimetableEntry } from "./types";

/** The editable shape of one lesson in the dialog. Plain data, so server and client can both import it. */
export interface LessonDraft {
  /** Set when editing an existing lesson. */
  id: string | null;
  dayOfWeek: number;
  periodId: string;
  subjectId: string;
  teacherId: string;
  room: string;
}

/** A blank lesson for a clicked cell, or the stored values of the lesson being edited. */
export function draftFor(
  cell: { dayOfWeek: number; periodId: string },
  entry: TimetableEntry | undefined,
  defaultRoom: string | null,
): LessonDraft {
  return entry
    ? { id: entry.id, dayOfWeek: entry.dayOfWeek, periodId: entry.periodId, subjectId: entry.subjectId, teacherId: entry.teacherId, room: entry.room ?? "" }
    : { id: null, dayOfWeek: cell.dayOfWeek, periodId: cell.periodId, subjectId: "", teacherId: "", room: defaultRoom ?? "" };
}
