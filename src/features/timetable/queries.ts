import "server-only";
import { and, asc, eq, ne } from "drizzle-orm";
import { db } from "@/db/client";
import { classes, sections, subjects, teachers, timetableEntries, timetablePeriods } from "@/db/schema";
import { formatTime } from "@/lib/dates";
import type { BusySlot, TimetableEntry, TimetablePeriod } from "./types";

/** Every period of the school day, in clock order. */
export async function listPeriods(): Promise<TimetablePeriod[]> {
  const rows = await db
    .select({
      id: timetablePeriods.id,
      name: timetablePeriods.name,
      kind: timetablePeriods.kind,
      startTime: timetablePeriods.startTime,
      endTime: timetablePeriods.endTime,
      isActive: timetablePeriods.isActive,
    })
    .from(timetablePeriods)
    .orderBy(asc(timetablePeriods.startTime), asc(timetablePeriods.sortOrder));
  return rows.map((r) => ({ ...r, startTime: formatTime(r.startTime), endTime: formatTime(r.endTime) }));
}

const entryColumns = {
  id: timetableEntries.id,
  sectionId: timetableEntries.sectionId,
  sectionName: sections.name,
  className: classes.name,
  dayOfWeek: timetableEntries.dayOfWeek,
  periodId: timetableEntries.periodId,
  subjectId: timetableEntries.subjectId,
  subjectName: subjects.name,
  subjectCode: subjects.code,
  teacherId: timetableEntries.teacherId,
  teacherName: teachers.fullName,
  room: timetableEntries.room,
};

/** The lessons of one section in one session. */
export async function sectionEntries(sessionId: string, sectionId: string): Promise<TimetableEntry[]> {
  return db
    .select(entryColumns)
    .from(timetableEntries)
    .innerJoin(sections, eq(sections.id, timetableEntries.sectionId))
    .innerJoin(classes, eq(classes.id, sections.classId))
    .innerJoin(subjects, eq(subjects.id, timetableEntries.subjectId))
    .innerJoin(teachers, eq(teachers.id, timetableEntries.teacherId))
    .innerJoin(timetablePeriods, eq(timetablePeriods.id, timetableEntries.periodId))
    .where(and(eq(timetableEntries.sessionId, sessionId), eq(timetableEntries.sectionId, sectionId)))
    .orderBy(asc(timetableEntries.dayOfWeek), asc(timetablePeriods.startTime));
}

/** The lessons a teacher gives across every section in one session. */
export async function teacherEntries(sessionId: string, teacherId: string): Promise<TimetableEntry[]> {
  return db
    .select(entryColumns)
    .from(timetableEntries)
    .innerJoin(sections, eq(sections.id, timetableEntries.sectionId))
    .innerJoin(classes, eq(classes.id, sections.classId))
    .innerJoin(subjects, eq(subjects.id, timetableEntries.subjectId))
    .innerJoin(teachers, eq(teachers.id, timetableEntries.teacherId))
    .innerJoin(timetablePeriods, eq(timetablePeriods.id, timetableEntries.periodId))
    .where(and(eq(timetableEntries.sessionId, sessionId), eq(timetableEntries.teacherId, teacherId)))
    .orderBy(asc(timetableEntries.dayOfWeek), asc(timetablePeriods.startTime));
}

/**
 * Slots teachers already teach in OTHER sections of the session. The database
 * refuses a double booking anyway; this lets the form warn before the attempt.
 */
export async function busySlotsElsewhere(sessionId: string, sectionId: string): Promise<BusySlot[]> {
  const rows = await db
    .select({
      teacherId: timetableEntries.teacherId,
      dayOfWeek: timetableEntries.dayOfWeek,
      periodId: timetableEntries.periodId,
      className: classes.name,
      sectionName: sections.name,
    })
    .from(timetableEntries)
    .innerJoin(sections, eq(sections.id, timetableEntries.sectionId))
    .innerJoin(classes, eq(classes.id, sections.classId))
    .where(and(eq(timetableEntries.sessionId, sessionId), ne(timetableEntries.sectionId, sectionId)));
  return rows.map((r) => ({
    teacherId: r.teacherId,
    dayOfWeek: r.dayOfWeek,
    periodId: r.periodId,
    where: `${r.className} ${r.sectionName}`,
  }));
}
