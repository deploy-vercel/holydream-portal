"use client";

import { Coffee, DoorOpen, Plus } from "lucide-react";
import { cn } from "@/lib/utils";
import type { TimetableDay } from "./schemas";
import { subjectAccent, type TimetableEntry, type TimetablePeriod } from "./types";

export interface GridCell {
  dayOfWeek: number;
  periodId: string;
}

/** "teacher" shows the class and section of each lesson (a teacher's own routine); "section" shows who teaches it. */
export type GridAudience = "section" | "teacher";

function LessonCard({ entry, onOpen, canEdit, audience }: { entry: TimetableEntry; onOpen: () => void; canEdit: boolean; audience: GridAudience }) {
  const body = (
    <>
      <span className="block truncate text-sm font-semibold">{entry.subjectName}</span>
      <span className="block truncate text-xs opacity-80">{audience === "teacher" ? `${entry.className} ${entry.sectionName}` : entry.teacherName}</span>
      {entry.room && (
        <span className="mt-0.5 inline-flex items-center gap-1 text-[11px] opacity-70">
          <DoorOpen className="size-3" aria-hidden /> {entry.room}
        </span>
      )}
    </>
  );
  const cls = cn("block h-full w-full rounded-xl border p-2.5 text-left transition-all", subjectAccent(entry.subjectId));
  return canEdit ? (
    <button type="button" onClick={onOpen} aria-label={`Edit ${entry.subjectName}`} className={cn(cls, "hover:-translate-y-0.5 hover:shadow-md focus-visible:ring-2 focus-visible:ring-ring")}>
      {body}
    </button>
  ) : (
    <div className={cls}>{body}</div>
  );
}

function EmptyCell({ onAdd, canEdit, label }: { onAdd: () => void; canEdit: boolean; label: string }) {
  if (!canEdit) return <div className="h-full min-h-14 rounded-xl border border-dashed border-border/60" aria-hidden />;
  return (
    <button
      type="button"
      onClick={onAdd}
      aria-label={label}
      className="no-print flex h-full min-h-14 w-full items-center justify-center rounded-xl border border-dashed text-muted-foreground/60 transition-colors hover:border-primary/50 hover:bg-primary/5 hover:text-primary focus-visible:ring-2 focus-visible:ring-ring"
    >
      <Plus className="size-4" aria-hidden />
    </button>
  );
}

/** Weekly routine of one section: periods down the side, days across the top. */
export function TimetableGrid({
  days,
  periods,
  entries,
  today,
  canEdit = false,
  audience = "section",
  onCell,
}: {
  days: readonly TimetableDay[];
  periods: TimetablePeriod[];
  entries: TimetableEntry[];
  /** ISO weekday of today in the school's zone, to highlight the column. */
  today: number;
  canEdit?: boolean;
  audience?: GridAudience;
  onCell?: (cell: GridCell, entry: TimetableEntry | undefined) => void;
}) {
  const at = (day: number, periodId: string) => entries.find((e) => e.dayOfWeek === day && e.periodId === periodId);

  return (
    <div className="panel-shadow overflow-x-auto rounded-2xl border bg-card">
      <table className="w-full min-w-[44rem] border-separate border-spacing-0 text-sm">
        <thead>
          <tr>
            <th scope="col" className="sticky left-0 z-10 w-28 border-b bg-muted/60 px-3 py-3 text-left text-xs font-semibold tracking-wider text-muted-foreground uppercase">Period</th>
            {days.map((d) => (
              <th
                key={d.value}
                scope="col"
                className={cn("border-b px-2 py-3 text-center text-xs font-semibold tracking-wider uppercase", d.value === today ? "bg-primary/10 text-primary" : "bg-muted/60 text-muted-foreground")}
              >
                {d.label}
                {d.value === today && <span className="ml-1.5 rounded-full bg-primary px-1.5 py-0.5 text-[10px] text-primary-foreground normal-case">Today</span>}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {periods.map((p) => (
            <tr key={p.id}>
              <th scope="row" className="sticky left-0 z-10 border-b bg-card px-3 py-2 text-left align-middle">
                <span className="block text-sm font-semibold">{p.name}</span>
                <span className="tabular block text-xs font-normal text-muted-foreground">{p.startTime}–{p.endTime}</span>
              </th>
              {p.kind === "break" ? (
                <td colSpan={days.length} className="border-b bg-muted/30 px-3 py-2 text-center text-xs font-medium text-muted-foreground">
                  <span className="inline-flex items-center gap-1.5"><Coffee className="size-3.5" aria-hidden /> {p.name}</span>
                </td>
              ) : (
                days.map((d) => {
                  const entry = at(d.value, p.id);
                  return (
                    <td key={d.value} className={cn("border-b p-1.5 align-top", d.value === today && "bg-primary/5")}>
                      {entry ? (
                        <LessonCard entry={entry} canEdit={canEdit} audience={audience} onOpen={() => onCell?.({ dayOfWeek: d.value, periodId: p.id }, entry)} />
                      ) : (
                        <EmptyCell canEdit={canEdit} label={`Add lesson on ${d.label}, ${p.name}`} onAdd={() => onCell?.({ dayOfWeek: d.value, periodId: p.id }, undefined)} />
                      )}
                    </td>
                  );
                })
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
