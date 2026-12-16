"use client";

import { BookOpen } from "lucide-react";
import { FormDialog } from "@/components/shared/form-dialog";
import type { LessonDraft } from "./lesson-draft";
import { LessonForm } from "./lesson-form";
import type { BusySlot, TimetableEntry, TimetablePeriod, TimetableSubject, TimetableTeacher } from "./types";

/** Add or edit one lesson of a section without leaving the timetable. */
export function LessonDialog({
  open,
  onOpenChange,
  draft,
  sectionId,
  sectionLabel,
  periods,
  subjects,
  teachers,
  busy,
  entries,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  draft: LessonDraft | null;
  sectionId: string;
  sectionLabel: string;
  periods: TimetablePeriod[];
  subjects: TimetableSubject[];
  teachers: TimetableTeacher[];
  busy: BusySlot[];
  entries: TimetableEntry[];
}) {
  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title={draft?.id ? "Edit lesson" : "Add lesson"}
      description={`Weekly routine of ${sectionLabel}.`}
      icon={<BookOpen aria-hidden />}
      tone="from-sky-500 to-blue-600"
    >
      {draft && (
        // Remounts per draft, so the form state always starts from the clicked cell.
        <LessonForm
          key={`${draft.id ?? "new"}-${draft.dayOfWeek}-${draft.periodId}`}
          draft={draft}
          sectionId={sectionId}
          periods={periods}
          subjects={subjects}
          teachers={teachers}
          busy={busy}
          entries={entries}
          onDone={() => onOpenChange(false)}
        />
      )}
    </FormDialog>
  );
}
