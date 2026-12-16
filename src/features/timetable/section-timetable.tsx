"use client";

import { useState } from "react";
import { CalendarClock, Clock, Printer } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { Button } from "@/components/ui/button";
import { draftFor, type LessonDraft } from "./lesson-draft";
import { LessonDialog } from "./lesson-dialog";
import { PeriodsDialog } from "./periods-dialog";
import type { TimetableDay } from "./schemas";
import { TimetableGrid, type GridCell } from "./timetable-grid";
import { gridPeriods, type BusySlot, type TimetableEntry, type TimetablePeriod, type TimetableSubject, type TimetableTeacher } from "./types";

function Figure({ value, label }: { value: React.ReactNode; label: string }) {
  return (
    <div className="rounded-xl bg-muted/40 px-3.5 py-2.5">
      <p className="tabular text-xl font-semibold">{value}</p>
      <p className="text-xs text-muted-foreground">{label}</p>
    </div>
  );
}

/** The "Timetable" tab of a section: weekly routine, with editing for those allowed to manage it. */
export function SectionTimetable({
  sectionId,
  sectionLabel,
  defaultRoom,
  days,
  periods,
  entries,
  subjects,
  teachers,
  busy,
  today,
  canEdit,
}: {
  sectionId: string;
  sectionLabel: string;
  defaultRoom: string | null;
  days: readonly TimetableDay[];
  periods: TimetablePeriod[];
  entries: TimetableEntry[];
  subjects: TimetableSubject[];
  teachers: TimetableTeacher[];
  busy: BusySlot[];
  today: number;
  canEdit: boolean;
}) {
  const [draft, setDraft] = useState<LessonDraft | null>(null);
  const [lessonOpen, setLessonOpen] = useState(false);
  const [periodsOpen, setPeriodsOpen] = useState(false);

  const shown = gridPeriods(periods, entries);
  const lessonSlots = shown.filter((p) => p.kind === "lesson").length * days.length;
  const scheduledSubjects = new Set(entries.map((e) => e.subjectId));
  const unscheduled = subjects.filter((s) => !scheduledSubjects.has(s.subjectId));

  function openCell(cell: GridCell, entry: TimetableEntry | undefined) {
    setDraft(draftFor(cell, entry, defaultRoom));
    setLessonOpen(true);
  }

  const periodsButton = canEdit && (
    <Button type="button" variant="outline" onClick={() => setPeriodsOpen(true)}>
      <Clock className="size-4" aria-hidden /> School periods
    </Button>
  );

  return (
    <div className="space-y-4">
      {shown.length === 0 ? (
        <EmptyState
          icon={<CalendarClock aria-hidden />}
          title="No periods yet"
          description="Set up the school day once (for example Period 1 at 09:00, a break, Period 2…) and every section can build its timetable from it."
          action={periodsButton || undefined}
        />
      ) : (
        <>
          <div className="no-print flex flex-wrap items-center justify-between gap-3">
            <div className="grid grid-cols-3 gap-2">
              <Figure value={entries.length} label="Lessons scheduled" />
              <Figure value={Math.max(lessonSlots - entries.length, 0)} label="Free slots" />
              <Figure value={unscheduled.length} label="Subjects not placed" />
            </div>
            <div className="flex flex-wrap gap-2">
              {periodsButton}
              <Button type="button" variant="outline" onClick={() => window.print()}>
                <Printer className="size-4" aria-hidden /> Print
              </Button>
            </div>
          </div>

          {canEdit && unscheduled.length > 0 && entries.length > 0 && (
            <p className="no-print rounded-xl bg-warning/20 p-3 text-sm text-warning-foreground dark:text-warning">
              Not on the timetable yet: {unscheduled.map((s) => s.name).join(", ")}.
            </p>
          )}

          <TimetableGrid days={days} periods={shown} entries={entries} today={today} canEdit={canEdit} onCell={openCell} />
          {canEdit && <p className="no-print text-xs text-muted-foreground">Click an empty slot to add a lesson, or a lesson to edit or delete it.</p>}
        </>
      )}

      {canEdit && (
        <>
          <LessonDialog
            open={lessonOpen}
            onOpenChange={setLessonOpen}
            draft={draft}
            sectionId={sectionId}
            sectionLabel={sectionLabel}
            periods={shown}
            subjects={subjects}
            teachers={teachers}
            busy={busy}
            entries={entries}
          />
          <PeriodsDialog open={periodsOpen} onOpenChange={setPeriodsOpen} periods={periods} />
        </>
      )}
    </div>
  );
}
