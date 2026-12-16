"use client";

import { FormField } from "@/components/shared/form-field";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { LessonDraft } from "./lesson-draft";
import { DAYS } from "./schemas";
import type { TimetablePeriod, TimetableSubject, TimetableTeacher } from "./types";

/** The inputs of the lesson dialog. Presentational: the form owns the state and the rules. */
export function LessonFields({
  form,
  errors,
  periods,
  subjects,
  teachers,
  assigned,
  set,
  onSubject,
}: {
  form: LessonDraft;
  errors: Record<string, string>;
  periods: TimetablePeriod[];
  subjects: TimetableSubject[];
  teachers: TimetableTeacher[];
  assigned: TimetableSubject | undefined;
  set: <K extends keyof LessonDraft>(key: K, value: LessonDraft[K]) => void;
  onSubject: (subjectId: string) => void;
}) {
  const teacherHint = assigned?.teacherName
    ? `Assigned to this subject: ${assigned.teacherName}`
    : assigned
      ? "No teacher is assigned to this subject yet."
      : undefined;

  return (
    <>
      <div className="grid gap-3 sm:grid-cols-2">
        <FormField id="lesson-day" label="Day" required error={errors.dayOfWeek}>
          <Select value={String(form.dayOfWeek)} onValueChange={(v) => set("dayOfWeek", Number(v ?? form.dayOfWeek))}>
            <SelectTrigger id="lesson-day" className="w-full"><SelectValue /></SelectTrigger>
            <SelectContent>{DAYS.map((d) => <SelectItem key={d.value} value={String(d.value)}>{d.label}</SelectItem>)}</SelectContent>
          </Select>
        </FormField>
        <FormField id="lesson-period" label="Period" required error={errors.periodId}>
          <Select value={form.periodId} onValueChange={(v) => set("periodId", v ?? "")}>
            <SelectTrigger id="lesson-period" className="w-full"><SelectValue placeholder="Choose" /></SelectTrigger>
            <SelectContent>
              {periods.map((p) => <SelectItem key={p.id} value={p.id}>{p.name} · {p.startTime}–{p.endTime}</SelectItem>)}
            </SelectContent>
          </Select>
        </FormField>
      </div>

      <FormField id="lesson-subject" label="Subject" required error={errors.subjectId} hint={subjects.length === 0 ? "Add subjects to this class first." : undefined}>
        <Select value={form.subjectId} onValueChange={(v) => onSubject(v ?? "")}>
          <SelectTrigger id="lesson-subject" className="w-full"><SelectValue placeholder="Choose a subject" /></SelectTrigger>
          <SelectContent>{subjects.map((s) => <SelectItem key={s.subjectId} value={s.subjectId}>{s.name}</SelectItem>)}</SelectContent>
        </Select>
      </FormField>

      <FormField id="lesson-teacher" label="Teacher" required error={errors.teacherId} hint={teacherHint}>
        <Select value={form.teacherId} onValueChange={(v) => set("teacherId", v ?? "")}>
          <SelectTrigger id="lesson-teacher" className="w-full"><SelectValue placeholder="Choose a teacher" /></SelectTrigger>
          <SelectContent>{teachers.map((t) => <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>)}</SelectContent>
        </Select>
      </FormField>

      <FormField id="lesson-room" label="Room (optional)" error={errors.room}>
        <Input id="lesson-room" value={form.room} maxLength={30} onChange={(e) => set("room", e.target.value)} />
      </FormField>
    </>
  );
}
