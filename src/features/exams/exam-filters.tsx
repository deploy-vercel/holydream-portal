"use client";

import { Plus, Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { examTypeMeta } from "./exam-meta";
import { EXAM_TYPES } from "./schemas";
import type { listSessions } from "@/features/academic/queries";

export interface ExamFilterState {
  query: string;
  session: string;
  type: string;
  phase: string;
}

const control = "h-9 min-w-0 rounded-lg border border-input bg-background px-2.5 text-sm outline-none transition-colors hover:border-ring/50 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30";

/** Search and filters for the exam list. Filtering happens in the browser: an exam list is small. */
export function ExamFilters({ value, onChange, sessions, isFiltered, onReset, onCreate }: { value: ExamFilterState; onChange: (patch: Partial<ExamFilterState>) => void; sessions: Awaited<ReturnType<typeof listSessions>>; isFiltered: boolean; onReset: () => void; onCreate: () => void }) {
  return (
    <div className="no-print panel-shadow flex flex-col gap-2 rounded-2xl border bg-card p-3 sm:flex-row sm:flex-wrap sm:items-center">
      <div className="relative w-full sm:max-w-xs sm:flex-1">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
        <Input type="search" value={value.query} onChange={(e) => onChange({ query: e.target.value })} placeholder="Search exams" aria-label="Search exams" className="h-9 pl-9" />
      </div>
      <select aria-label="Session" value={value.session} onChange={(e) => onChange({ session: e.target.value })} className={control}>
        <option value="">All sessions</option>
        {sessions.map((s) => <option key={s.id} value={s.id}>{s.name}{s.isCurrent ? " (current)" : ""}</option>)}
      </select>
      <select aria-label="Type" value={value.type} onChange={(e) => onChange({ type: e.target.value })} className={control}>
        <option value="">All types</option>
        {EXAM_TYPES.map((t) => <option key={t} value={t}>{examTypeMeta(t).label}</option>)}
      </select>
      <select aria-label="Schedule" value={value.phase} onChange={(e) => onChange({ phase: e.target.value })} className={control}>
        <option value="">Any time</option>
        <option value="upcoming">Upcoming</option>
        <option value="ongoing">Ongoing</option>
        <option value="finished">Finished</option>
        <option value="unscheduled">Not scheduled</option>
      </select>
      {isFiltered && (
        <button type="button" onClick={onReset} className="inline-flex h-9 items-center gap-1 rounded-lg px-2.5 text-sm text-destructive transition-colors hover:bg-destructive/10">
          <X className="size-3.5" aria-hidden /> Reset
        </button>
      )}
      <Button className="h-9 sm:ml-auto" onClick={onCreate}><Plus aria-hidden /> New exam</Button>
    </div>
  );
}
